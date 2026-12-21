package com.museedle.zipmoa;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.nio.charset.Charset;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.CRC32;
import java.util.zip.Deflater;
import java.util.zip.Inflater;

/**
 * 비밀번호 ZIP(ZipCrypto) 쓰기/읽기. ZIP 형식을 직접 작성해
 * 표준 도구(Windows 탐색기, unzip, Python zipfile)와 호환된다.
 */
final class EncryptedZip {
    private static final Charset UTF8 = Charset.forName("UTF-8");

    static final class EntryInfo {
        String name; long size; long compressedSize; long crc; long localOffset;
        boolean directory; boolean encrypted; int method; long time;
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

        private void write(byte[] b) throws IOException { out.write(b); written += b.length; }
        private void w16(int v) throws IOException { write(new byte[]{(byte) v, (byte) (v >>> 8)}); }
        private void w32(long v) throws IOException {
            write(new byte[]{(byte) v, (byte) (v >>> 8), (byte) (v >>> 16), (byte) (v >>> 24)});
        }

        void add(String name, byte[] data) throws IOException {
            byte[] nameBytes = name.getBytes(UTF8);
            CRC32 crc = new CRC32(); crc.update(data);
            long crcVal = crc.getValue();
            // 압축 (raw deflate)
            byte[] comp;
            int method;
            if (level == Deflater.NO_COMPRESSION) {
                comp = data; method = 0;
            } else {
                Deflater d = new Deflater(level, true);
                d.setInput(data); d.finish();
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                while (!d.finished()) { int n = d.deflate(buf); bos.write(buf, 0, n); }
                d.end();
                comp = bos.toByteArray(); method = 8;
            }
            // 암호화: 12바이트 헤더(마지막 바이트 = CRC 상위 바이트) + 데이터
            ZipCrypto crypto = new ZipCrypto(password);
            byte[] header = new byte[12];
            random.nextBytes(header);
            header[11] = (byte) (crcVal >>> 24);
            crypto.encrypt(header, 0, 12);
            byte[] enc = comp.clone();
            crypto.encrypt(enc, 0, enc.length);
            long compSize = 12L + enc.length;

            long offset = written;
            int flags = 0x01 | 0x800; // 암호화 + UTF-8 이름
            w32(0x04034b50L); w16(20); w16(flags); w16(method);
            w16(0); w16(0x21); // 시간/날짜 (1980-01-01 고정 대신 최소값)
            w32(crcVal); w32(compSize); w32(data.length);
            w16(nameBytes.length); w16(0);
            write(nameBytes); write(header); write(enc);
            central.add(new Object[]{nameBytes, flags, method, crcVal, compSize,
                    (long) data.length, offset});
        }

        void finish() throws IOException {
            long cdStart = written;
            for (Object[] c : central) {
                byte[] nameBytes = (byte[]) c[0];
                w32(0x02014b50L); w16(20); w16(20); w16((Integer) c[1]); w16((Integer) c[2]);
                w16(0); w16(0x21);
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
            int tail = (int) Math.min(len, 65557);
            byte[] buf = new byte[tail];
            raf.seek(len - tail); raf.readFully(buf);
            int eocd = -1;
            for (int i = tail - 22; i >= 0; i--) {
                if (u32(buf, i) == 0x06054b50L) { eocd = i; break; }
            }
            if (eocd < 0) throw new IOException("ZIP 형식이 아니에요");
            int count = u16(buf, eocd + 10);
            long cdOff = u32(buf, eocd + 16);
            List<EntryInfo> out = new ArrayList<>();
            raf.seek(cdOff);
            for (int i = 0; i < count; i++) {
                byte[] h = new byte[46]; raf.readFully(h);
                if (u32(h, 0) != 0x02014b50L) break;
                EntryInfo e = new EntryInfo();
                int flags = u16(h, 8);
                e.encrypted = (flags & 1) != 0;
                e.method = u16(h, 10);
                e.crc = u32(h, 16);
                e.compressedSize = u32(h, 20);
                e.size = u32(h, 24);
                int nameLen = u16(h, 28), extraLen = u16(h, 30), commentLen = u16(h, 32);
                e.localOffset = u32(h, 42);
                byte[] nb = new byte[nameLen]; raf.readFully(nb);
                e.name = new String(nb, UTF8);
                e.directory = e.name.endsWith("/");
                raf.seek(raf.getFilePointer() + extraLen + commentLen);
                out.add(e);
            }
            return out;
        }
    }

    /** 항목 내용을 복호화해 반환. 비밀번호 틀리면 IOException. */
    static byte[] readEntry(File file, EntryInfo e, String password) throws IOException {
        try (RandomAccessFile raf = new RandomAccessFile(file, "r")) {
            raf.seek(e.localOffset);
            byte[] h = new byte[30]; raf.readFully(h);
            if (u32(h, 0) != 0x04034b50L) throw new IOException("항목 헤더 오류");
            int nameLen = u16(h, 26), extraLen = u16(h, 28);
            raf.seek(e.localOffset + 30 + nameLen + extraLen);
            byte[] raw = new byte[(int) e.compressedSize];
            raf.readFully(raw);
            byte[] comp = raw;
            if (e.encrypted) {
                if (password == null || password.isEmpty())
                    throw new IOException("비밀번호가 필요해요");
                ZipCrypto crypto = new ZipCrypto(password.getBytes(UTF8));
                crypto.decrypt(raw, 0, raw.length);
                if ((raw[11] & 0xFF) != (int) (e.crc >>> 24))
                    throw new IOException("비밀번호가 틀렸어요");
                comp = new byte[raw.length - 12];
                System.arraycopy(raw, 12, comp, 0, comp.length);
            }
            byte[] data;
            if (e.method == 0) {
                data = comp;
            } else if (e.method == 8) {
                Inflater inf = new Inflater(true);
                inf.setInput(comp);
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] b = new byte[8192];
                try {
                    while (!inf.finished()) {
                        int n = inf.inflate(b);
                        if (n == 0) break;
                        bos.write(b, 0, n);
                    }
                } catch (Exception ex) { throw new IOException("압축 해제 실패"); }
                inf.end();
                data = bos.toByteArray();
            } else throw new IOException("지원하지 않는 압축 방식이에요");
            CRC32 crc = new CRC32(); crc.update(data);
            if (crc.getValue() != e.crc) throw new IOException("비밀번호가 틀렸거나 파일이 손상됐어요");
            return data;
        }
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
}
