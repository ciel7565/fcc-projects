package com.museedle.zipmoa;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.nio.ByteBuffer;
import java.nio.charset.Charset;
import java.nio.charset.CharsetDecoder;
import java.nio.charset.CodingErrorAction;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.CRC32;
import java.util.zip.Deflater;
import java.util.zip.Inflater;

/**
 * 비밀번호 ZIP(ZipCrypto) 쓰기/읽기. ZIP 형식을 직접 작성해
 * 표준 도구(Windows 탐색기, unzip, Python zipfile)와 호환된다.
 * 읽기: ZIP64·데이터 디스크립터·CP949 파일명·앞에 붙은 데이터(SFX)도 처리.
 * 쓰기: 스트리밍이라 큰 파일도 메모리에 다 올리지 않는다 (ZIP64 쓰기는 미지원, 넘으면 명시 오류).
 */
final class EncryptedZip {
    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final long MAX32 = 0xFFFFFFFFL;

    static final class EntryInfo {
        String name; long size; long compressedSize; long crc; long localOffset;
        boolean directory; boolean encrypted; int method; long time;
        int flags; int dosTime;
    }

    // ---------- 쓰기 ----------
    static final class Writer {
        private final OutputStream out;
        private final byte[] password;
        private final int level;
        private final List<Object[]> central = new ArrayList<>();
        private long written;
        private final SecureRandom random = new SecureRandom();

        Writer(OutputStream out, String password, int level) {
            this.out = out;
            this.password = password.getBytes(UTF8);
            this.level = level;
        }

        private void write(byte[] b) throws IOException { write(b, 0, b.length); }
        private void write(byte[] b, int off, int len) throws IOException {
            out.write(b, off, len); written += len;
        }
        private void w16(int v) throws IOException { write(new byte[]{(byte) v, (byte) (v >>> 8)}); }
        private void w32(long v) throws IOException {
            write(new byte[]{(byte) v, (byte) (v >>> 8), (byte) (v >>> 16), (byte) (v >>> 24)});
        }

        void add(String name, byte[] data) throws IOException {
            CRC32 crc = new CRC32(); crc.update(data);
            addStream(name, data.length, crc.getValue(), new ByteArrayInputStream(data));
        }

        /** size·crc를 미리 아는 스트림을 암호화해 넣는다. 읽은 내용이 다르면 예외. */
        void addStream(String name, long size, long crcVal, InputStream in) throws IOException {
            byte[] nameBytes = name.getBytes(UTF8);
            if (central.size() >= 0xFFFF) throw new IOException("파일이 65,535개를 넘어 비밀번호 ZIP으로 만들 수 없어요");
            if (nameBytes.length > 0xFFFF) throw new IOException("파일명이 너무 길어요: " + name);
            if (size > MAX32 || written > MAX32)
                throw new IOException("4GB를 넘는 파일은 비밀번호 ZIP으로 만들 수 없어요: " + name);
            int method = level == Deflater.NO_COMPRESSION ? 0 : 8;
            // 데이터 디스크립터(bit3)를 쓰므로 암호 헤더 확인 바이트는 DOS 시간 상위 바이트
            int dosTime = 0;
            int flags = 0x01 | 0x08 | 0x800; // 암호화 + 디스크립터 + UTF-8 이름
            long offset = written;
            w32(0x04034b50L); w16(20); w16(flags); w16(method);
            w16(dosTime); w16(0x21); // 1980-01-01
            w32(0); w32(0); w32(0); // 실제 값은 디스크립터·중앙 디렉터리에
            w16(nameBytes.length); w16(0);
            write(nameBytes);

            ZipCrypto crypto = new ZipCrypto(password);
            byte[] header = new byte[12];
            random.nextBytes(header);
            header[11] = (byte) (dosTime >>> 8);
            crypto.encrypt(header, 0, 12);
            write(header);
            long compSize = 12;

            CRC32 actualCrc = new CRC32();
            long readTotal = 0;
            byte[] buf = new byte[65536];
            if (method == 0) {
                int r;
                while ((r = in.read(buf)) != -1) {
                    actualCrc.update(buf, 0, r); readTotal += r;
                    crypto.encrypt(buf, 0, r);
                    write(buf, 0, r); compSize += r;
                }
            } else {
                Deflater d = new Deflater(level, true);
                byte[] cbuf = new byte[65536];
                try {
                    int r;
                    while ((r = in.read(buf)) != -1) {
                        actualCrc.update(buf, 0, r); readTotal += r;
                        d.setInput(buf, 0, r);
                        while (!d.needsInput()) {
                            int n = d.deflate(cbuf);
                            if (n > 0) {
                                crypto.encrypt(cbuf, 0, n);
                                write(cbuf, 0, n); compSize += n;
                            }
                        }
                    }
                    d.finish();
                    while (!d.finished()) {
                        int n = d.deflate(cbuf);
                        if (n > 0) {
                            crypto.encrypt(cbuf, 0, n);
                            write(cbuf, 0, n); compSize += n;
                        } else if (!d.finished()) {
                            throw new IOException("압축에 실패했어요: " + name);
                        }
                    }
                } finally { d.end(); }
            }
            if (readTotal != size || actualCrc.getValue() != crcVal)
                throw new IOException("파일이 읽는 중에 바뀌었어요: " + name);
            if (compSize > MAX32) throw new IOException("4GB를 넘는 파일은 비밀번호 ZIP으로 만들 수 없어요: " + name);
            // 데이터 디스크립터
            w32(0x08074b50L); w32(crcVal); w32(compSize); w32(size);
            central.add(new Object[]{nameBytes, flags, method, crcVal, compSize, size, offset, dosTime});
        }

        void finish() throws IOException {
            long cdStart = written;
            if (cdStart > MAX32) throw new IOException("ZIP이 4GB를 넘어 비밀번호 ZIP으로 만들 수 없어요");
            for (Object[] c : central) {
                byte[] nameBytes = (byte[]) c[0];
                w32(0x02014b50L); w16(20); w16(20); w16((Integer) c[1]); w16((Integer) c[2]);
                w16((Integer) c[7]); w16(0x21);
                w32((Long) c[3]); w32((Long) c[4]); w32((Long) c[5]);
                w16(nameBytes.length); w16(0); w16(0); w16(0); w16(0);
                w32(0); w32((Long) c[6]);
                write(nameBytes);
            }
            long cdSize = written - cdStart;
            w32(0x06054b50L); w16(0); w16(0);
            w16(central.size()); w16(central.size());
            w32(cdSize); w32(cdStart); w16(0);
            out.flush();
        }
    }

    // ---------- 읽기 ----------
    static List<EntryInfo> list(File file) throws IOException {
        try (RandomAccessFile raf = new RandomAccessFile(file, "r")) {
            long len = raf.length();
            if (len < 22) throw new IOException("ZIP 형식이 아니에요");
            int tail = (int) Math.min(len, 65557);
            byte[] buf = new byte[tail];
            raf.seek(len - tail); raf.readFully(buf);
            int eocd = -1;
            for (int i = tail - 22; i >= 0; i--) {
                // 코멘트 길이가 파일 끝과 정확히 맞아야 진짜 EOCD (코멘트 속 가짜 서명 배제)
                if (u32(buf, i) == 0x06054b50L && i + 22 + u16(buf, i + 20) == tail) { eocd = i; break; }
            }
            if (eocd < 0) throw new IOException("ZIP 형식이 아니에요");
            long eocdPos = len - tail + eocd;
            long count = u16(buf, eocd + 10);
            long cdSize = u32(buf, eocd + 12);
            long cdOff = u32(buf, eocd + 16);
            if (count == 0xFFFF || cdSize == MAX32 || cdOff == MAX32) {
                // ZIP64: EOCD 바로 앞 로케이터(20바이트) -> ZIP64 EOCD 레코드
                if (eocdPos < 20) throw new IOException("ZIP64 정보가 손상됐어요");
                byte[] loc = new byte[20];
                raf.seek(eocdPos - 20); raf.readFully(loc);
                if (u32(loc, 0) != 0x07064b50L) throw new IOException("ZIP64 정보가 손상됐어요");
                long recOff = u64(loc, 8);
                // 앞에 붙은 데이터(SFX)만큼 밀렸을 수 있어 보정 후보를 모두 시도
                byte[] rec = readZip64Record(raf, recOff, eocdPos);
                if (rec == null) throw new IOException("ZIP64 정보가 손상됐어요");
                count = u64(rec, 32);
                cdSize = u64(rec, 40);
                cdOff = u64(rec, 48);
            }
            if (count > 1000000) throw new IOException("ZIP 항목이 너무 많아요");
            // SFX 등 앞에 붙은 바이트만큼 오프셋 보정
            long shift = eocdPos - cdSize - cdOff;
            if (shift < 0) throw new IOException("ZIP 중앙 디렉터리가 손상됐어요");
            cdOff += shift;
            List<EntryInfo> out = new ArrayList<>();
            raf.seek(cdOff);
            for (long i = 0; i < count; i++) {
                byte[] h = new byte[46]; raf.readFully(h);
                if (u32(h, 0) != 0x02014b50L)
                    throw new IOException("ZIP 중앙 디렉터리가 손상됐어요");
                EntryInfo e = new EntryInfo();
                e.flags = u16(h, 8);
                e.encrypted = (e.flags & 1) != 0;
                e.method = u16(h, 10);
                e.dosTime = u16(h, 12);
                e.time = ((long) u16(h, 14) << 16) | e.dosTime;
                e.crc = u32(h, 16);
                e.compressedSize = u32(h, 20);
                e.size = u32(h, 24);
                int nameLen = u16(h, 28), extraLen = u16(h, 30), commentLen = u16(h, 32);
                e.localOffset = u32(h, 42);
                byte[] nb = new byte[nameLen]; raf.readFully(nb);
                byte[] extra = new byte[extraLen]; raf.readFully(extra);
                raf.seek(raf.getFilePointer() + commentLen);
                applyZip64Extra(e, extra);
                e.localOffset += shift;
                e.name = decodeName(nb, e.flags);
                e.directory = e.name.endsWith("/");
                out.add(e);
            }
            return out;
        }
    }

    private static byte[] readZip64Record(RandomAccessFile raf, long recOff, long eocdPos)
            throws IOException {
        // 로케이터 위치 = 레코드 끝. 레코드 크기를 모르니 끝에서 거꾸로 서명을 찾는다.
        long locPos = eocdPos - 20;
        long from = Math.max(0, locPos - 4096);
        byte[] buf = new byte[(int) (locPos - from)];
        raf.seek(from); raf.readFully(buf);
        for (int i = buf.length - 56; i >= 0; i--) {
            if (u32(buf, i) == 0x06064b50L) {
                byte[] rec = new byte[56];
                System.arraycopy(buf, i, rec, 0, 56);
                return rec;
            }
        }
        // 기록된 오프셋이 정확하면 그 위치도 시도
        if (recOff >= 0 && recOff + 56 <= raf.length()) {
            byte[] rec = new byte[56];
            raf.seek(recOff); raf.readFully(rec);
            if (u32(rec, 0) == 0x06064b50L) return rec;
        }
        return null;
    }

    private static void applyZip64Extra(EntryInfo e, byte[] extra) {
        int i = 0;
        while (i + 4 <= extra.length) {
            int tag = u16(extra, i), len = u16(extra, i + 2);
            int data = i + 4;
            if (data + len > extra.length) break;
            if (tag == 0x0001) {
                int p = data;
                if (e.size == MAX32 && p + 8 <= data + len) { e.size = u64(extra, p); p += 8; }
                if (e.compressedSize == MAX32 && p + 8 <= data + len) { e.compressedSize = u64(extra, p); p += 8; }
                if (e.localOffset == MAX32 && p + 8 <= data + len) { e.localOffset = u64(extra, p); p += 8; }
            }
            i = data + len;
        }
    }

    private static String decodeName(byte[] nb, int flags) {
        if ((flags & 0x800) != 0) return new String(nb, UTF8);
        // UTF-8 플래그 없는 옛 ZIP: 엄격한 UTF-8이면 UTF-8, 아니면 CP949(한국어 ZIP)
        try {
            CharsetDecoder dec = UTF8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT);
            return dec.decode(ByteBuffer.wrap(nb)).toString();
        } catch (Exception ex) {
            try { return new String(nb, Charset.forName("MS949")); }
            catch (Exception ex2) { return new String(nb, UTF8); }
        }
    }

    /** 항목 내용을 복호화해 스트림으로 쓴다. 비밀번호 틀리면 IOException. */
    static void readEntryTo(File file, EntryInfo e, String password, OutputStream out)
            throws IOException {
        try (RandomAccessFile raf = new RandomAccessFile(file, "r")) {
            raf.seek(e.localOffset);
            byte[] h = new byte[30]; raf.readFully(h);
            if (u32(h, 0) != 0x04034b50L) throw new IOException("항목 헤더 오류");
            int nameLen = u16(h, 26), extraLen = u16(h, 28);
            raf.seek(e.localOffset + 30 + nameLen + extraLen);
            long remaining = e.compressedSize;
            ZipCrypto crypto = null;
            if (e.encrypted) {
                if (password == null || password.isEmpty())
                    throw new IOException("비밀번호가 필요해요");
                if (remaining < 12) throw new IOException("암호화된 항목이 손상됐어요");
                byte[] header = new byte[12];
                raf.readFully(header);
                crypto = new ZipCrypto(password.getBytes(UTF8));
                crypto.decrypt(header, 0, 12);
                int expect = (e.flags & 0x08) != 0
                        ? (e.dosTime >>> 8) & 0xFF   // 디스크립터 사용 시 DOS 시간 상위 바이트
                        : (int) (e.crc >>> 24);
                if ((header[11] & 0xFF) != expect)
                    throw new IOException("비밀번호가 틀렸어요");
                remaining -= 12;
            }
            CRC32 crc = new CRC32();
            long produced = 0;
            byte[] buf = new byte[65536];
            if (e.method == 0) {
                while (remaining > 0) {
                    int want = (int) Math.min(buf.length, remaining);
                    int r = raf.read(buf, 0, want);
                    if (r < 0) throw new IOException("ZIP 파일이 중간에 끊겼어요");
                    remaining -= r;
                    if (crypto != null) crypto.decrypt(buf, 0, r);
                    crc.update(buf, 0, r);
                    out.write(buf, 0, r);
                    produced += r;
                }
            } else if (e.method == 8) {
                Inflater inf = new Inflater(true);
                byte[] obuf = new byte[65536];
                try {
                    while (!inf.finished()) {
                        if (inf.needsInput()) {
                            if (remaining <= 0) break;
                            int want = (int) Math.min(buf.length, remaining);
                            int r = raf.read(buf, 0, want);
                            if (r < 0) throw new IOException("ZIP 파일이 중간에 끊겼어요");
                            remaining -= r;
                            if (crypto != null) crypto.decrypt(buf, 0, r);
                            inf.setInput(buf, 0, r);
                        }
                        int n;
                        try { n = inf.inflate(obuf); }
                        catch (Exception ex) { throw new IOException("압축 해제 실패"); }
                        if (n > 0) {
                            crc.update(obuf, 0, n);
                            out.write(obuf, 0, n);
                            produced += n;
                        } else if (!inf.finished() && !inf.needsInput()) {
                            throw new IOException("압축 해제 실패");
                        }
                    }
                } finally { inf.end(); }
            } else throw new IOException("지원하지 않는 압축 방식이에요");
            if (produced != e.size || crc.getValue() != e.crc)
                throw new IOException("비밀번호가 틀렸거나 파일이 손상됐어요");
        }
    }

    /** 항목 내용을 복호화해 반환. 큰 파일은 readEntryTo를 쓸 것. */
    static byte[] readEntry(File file, EntryInfo e, String password) throws IOException {
        if (e.size > 64L * 1024 * 1024)
            throw new IOException("파일이 커서 한 번에 읽을 수 없어요. 꺼내기로 저장해 주세요");
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        readEntryTo(file, e, password, bos);
        return bos.toByteArray();
    }

    static boolean anyEncrypted(List<EntryInfo> list) {
        for (EntryInfo e : list) if (e.encrypted) return true;
        return false;
    }

    private static int u16(byte[] b, int o) { return (b[o] & 0xFF) | ((b[o + 1] & 0xFF) << 8); }
    private static long u32(byte[] b, int o) {
        return (b[o] & 0xFFL) | ((b[o + 1] & 0xFFL) << 8)
                | ((b[o + 2] & 0xFFL) << 16) | ((b[o + 3] & 0xFFL) << 24);
    }
    private static long u64(byte[] b, int o) {
        long v = 0;
        for (int i = 7; i >= 0; i--) v = (v << 8) | (b[o + i] & 0xFFL);
        return v;
    }
}
