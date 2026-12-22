package com.museedle.zipmoa;

import java.io.*;
import java.io.ByteArrayInputStream;
import java.nio.charset.Charset;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.GZIPInputStream;
import java.util.zip.GZIPOutputStream;

/** TAR(ustar) / GZIP / TAR.GZ 읽기·쓰기. 순수 Java, 외부 라이브러리 없음. */
final class ArchiveFormats {
    private static final Charset UTF8 = Charset.forName("UTF-8");

    static boolean isGzip(File f) {
        try (InputStream in = new FileInputStream(f)) {
            return in.read() == 0x1f && in.read() == 0x8b;
        } catch (Exception e) { return false; }
    }

    static boolean isRar(File f) {
        try (InputStream in = new FileInputStream(f)) {
            byte[] m = new byte[7]; int n = readFully(in, m);
            return n == 7 && m[0] == 'R' && m[1] == 'a' && m[2] == 'r' && m[3] == '!';
        } catch (Exception e) { return false; }
    }

    static boolean is7z(File f) {
        try (InputStream in = new FileInputStream(f)) {
            byte[] m = new byte[6]; int n = readFully(in, m);
            return n == 6 && m[0] == '7' && m[1] == 'z' && (m[2] & 0xFF) == 0xBC
                    && (m[3] & 0xFF) == 0xAF && (m[4] & 0xFF) == 0x27 && (m[5] & 0xFF) == 0x1C;
        } catch (Exception e) { return false; }
    }

    static boolean isTar(File f) {
        try (RandomAccessFile r = new RandomAccessFile(f, "r")) {
            if (r.length() < 512) return false;
            byte[] h = new byte[512]; r.readFully(h);
            boolean zero = true;
            for (byte x : h) if (x != 0) { zero = false; break; }
            if (zero) return true; // 빈 TAR (0 블록으로 시작)
            // ustar magic 또는 체크섬 검증 (부호 있는 옛 체크섬도 허용)
            String magic = new String(h, 257, 5, UTF8);
            if (magic.startsWith("ustar")) return true;
            long stored = parseOctal(h, 148, 8);
            long sum = 0, signedSum = 0;
            for (int i = 0; i < 512; i++) {
                int v = (i >= 148 && i < 156) ? ' ' : (h[i] & 0xFF);
                sum += v;
                signedSum += (i >= 148 && i < 156) ? ' ' : h[i];
            }
            return stored > 0 && (stored == sum || stored == signedSum);
        } catch (Exception e) { return false; }
    }

    private static long parseOctal(byte[] b, int off, int len) {
        // GNU base-256: 첫 바이트 최상위 비트가 켜져 있으면 2의 보수 빅엔디언
        if ((b[off] & 0x80) != 0) {
            long v = b[off] & 0x7F;
            for (int i = off + 1; i < off + len; i++) v = (v << 8) | (b[i] & 0xFFL);
            return v;
        }
        long v = 0; boolean any = false;
        for (int i = off; i < off + len; i++) {
            if (b[i] >= '0' && b[i] <= '7') { v = v * 8 + (b[i] - '0'); any = true; }
            else if (any) break;
        }
        return any ? v : 0;
    }

    private static String str(byte[] b, int off, int len) {
        int end = off;
        while (end < off + len && b[end] != 0) end++;
        return new String(b, off, end - off, UTF8); // 앞뒤 공백이 있는 파일명 보존
    }

    /** TAR를 읽어 항목 목록을 만들고, 파일 내용은 extractDir/인덱스 로 풀어 둔다. */
    static List<EncryptedZip.EntryInfo> listTar(File tar, File extractDir) throws IOException {
        extractDir.mkdirs();
        List<EncryptedZip.EntryInfo> out = new ArrayList<>();
        try (InputStream in = new BufferedInputStream(new FileInputStream(tar))) {
            byte[] h = new byte[512];
            int index = 0;
            String longName = null;
            String paxPath = null;
            while (true) {
                int read = readFully(in, h);
                if (read == 0) break;
                if (read < 512) throw new IOException("TAR 파일이 중간에 끊겼어요");
                boolean zero = true;
                for (byte x : h) if (x != 0) { zero = false; break; }
                if (zero) break;
                String name = str(h, 0, 100);
                String prefix = str(h, 345, 155);
                if (!prefix.isEmpty()) name = prefix + "/" + name;
                long size = parseOctal(h, 124, 12);
                if (size < 0) throw new IOException("TAR 항목 크기가 잘못됐어요: " + name);
                char type = (char) h[156];
                long padded = ((size + 511) / 512) * 512;
                if (type == 'L') { // GNU longname
                    if (size > 1024 * 1024) throw new IOException("TAR 파일명이 너무 길어요");
                    byte[] nb = new byte[(int) size];
                    if (readFully(in, nb) < nb.length) throw new IOException("TAR 파일이 중간에 끊겼어요");
                    skipFully(in, padded - size);
                    int end = nb.length;
                    while (end > 0 && nb[end - 1] == 0) end--;
                    longName = new String(nb, 0, end, UTF8);
                    continue;
                }
                if (type == 'x' || type == 'g') { // PAX 확장 헤더
                    if (size > 16 * 1024 * 1024) throw new IOException("TAR PAX 헤더가 너무 커요");
                    byte[] nb = new byte[(int) size];
                    if (readFully(in, nb) < nb.length) throw new IOException("TAR 파일이 중간에 끊겼어요");
                    skipFully(in, padded - size);
                    if (type == 'x') {
                        String parsed = parsePaxPath(nb);
                        if (parsed != null) paxPath = parsed;
                    }
                    continue;
                }
                if (type == 'S') throw new IOException("GNU sparse TAR는 아직 열 수 없어요: " + name);
                if (paxPath != null) { name = paxPath; paxPath = null; }
                else if (longName != null) { name = longName; longName = null; }
                boolean regular = type == '0' || type == 0 || type == '7';
                boolean directory = type == '5' || (regular && name.endsWith("/"));
                if (!regular && !directory) {
                    // 링크·장치 등: 내용 블록만 건너뛰고 목록에 넣지 않는다
                    // (넣으면 꺼낼 파일이 없어 전체 풀기가 실패했다)
                    skipFully(in, padded);
                    continue;
                }
                EncryptedZip.EntryInfo e = new EncryptedZip.EntryInfo();
                e.name = name;
                e.size = directory ? 0 : size;
                e.compressedSize = e.size;
                e.directory = directory;
                e.method = 0;
                e.localOffset = index;
                if (!directory) {
                    File dest = new File(extractDir, String.valueOf(index));
                    try (OutputStream os = new FileOutputStream(dest)) {
                        copyN(in, os, size);
                    }
                    skipFully(in, padded - size);
                } else {
                    skipFully(in, padded);
                }
                out.add(e);
                index++;
            }
        }
        return out;
    }

    private static String parsePaxPath(byte[] nb) {
        // PAX 레코드: "<바이트길이> <키>=<값>\n" 반복. 길이는 바이트 기준이라
        // 문자열로 먼저 바꾸면 한글 등 멀티바이트에서 어긋난다. 바이트로 파싱.
        int i = 0;
        while (i < nb.length) {
            int sp = i;
            while (sp < nb.length && nb[sp] != ' ') sp++;
            if (sp >= nb.length) break;
            int len;
            try { len = Integer.parseInt(new String(nb, i, sp - i, UTF8)); }
            catch (NumberFormatException ex) { break; }
            if (len <= 0 || i + len > nb.length) break;
            int recStart = sp + 1;
            int recEnd = i + len;
            while (recEnd > recStart && (nb[recEnd - 1] == '\n' || nb[recEnd - 1] == 0)) recEnd--;
            String rec = new String(nb, recStart, recEnd - recStart, UTF8);
            if (rec.startsWith("path=")) return rec.substring(5);
            i += len;
        }
        return null;
    }

    static void writeTarEntry(OutputStream os, String name, long size, InputStream in)
            throws IOException {
        writeTarEntry(os, name, size, in, '0');
    }

    private static void writeTarEntry(OutputStream os, String name, long size, InputStream in,
                                      char type) throws IOException {
        byte[] h = new byte[512];
        byte[] nb = name.getBytes(UTF8);
        if (nb.length > 100) { // GNU longname 항목
            byte[] lh = new byte[512];
            putStr(lh, 0, 100, "././@LongLink");
            putOctal(lh, 124, 12, nb.length + 1);
            lh[156] = 'L';
            putStr(lh, 257, 6, "ustar");
            finishHeader(lh);
            os.write(lh);
            os.write(nb); os.write(0);
            pad(os, nb.length + 1);
            int cut = 100;
            while (cut > 0 && (nb[cut] & 0xC0) == 0x80) cut--; // UTF-8 문자 중간에서 자르지 않기
            nb = java.util.Arrays.copyOf(nb, cut);
        }
        System.arraycopy(nb, 0, h, 0, Math.min(nb.length, 100));
        putOctal(h, 100, 8, 0644);
        putOctal(h, 108, 8, 0);
        putOctal(h, 116, 8, 0);
        putOctal(h, 124, 12, size);
        putOctal(h, 136, 12, System.currentTimeMillis() / 1000);
        h[156] = (byte) type;
        putStr(h, 257, 6, "ustar");
        putStr(h, 263, 2, "00");
        finishHeader(h);
        os.write(h);
        copyN(in, os, size); // 짧으면 예외 (손상된 TAR를 조용히 만들지 않기)
        if (in.read() != -1)
            throw new IOException("파일 크기가 읽는 중에 바뀌었어요: " + name);
        pad(os, size);
    }

    static void writeTarDir(OutputStream os, String name) throws IOException {
        String dir = name.endsWith("/") ? name : name + "/";
        writeTarEntry(os, dir, 0, new ByteArrayInputStream(new byte[0]), '5');
    }

    static void finishTar(OutputStream os) throws IOException {
        os.write(new byte[1024]);
        os.flush();
    }

    private static void pad(OutputStream os, long size) throws IOException {
        long rem = (512 - (size % 512)) % 512;
        if (rem > 0) os.write(new byte[(int) rem]);
    }

    private static void putStr(byte[] h, int off, int len, String s) {
        byte[] b = s.getBytes(UTF8);
        System.arraycopy(b, 0, h, off, Math.min(b.length, len));
    }

    private static void putOctal(byte[] h, int off, int len, long v) {
        String s = Long.toOctalString(v);
        if (s.length() > len - 1) {
            // 8GB 이상 등은 GNU base-256으로 기록 (예전엔 잘려서 손상됐다)
            for (int i = off + len - 1; i >= off; i--) { h[i] = (byte) v; v >>>= 8; }
            h[off] |= (byte) 0x80;
            return;
        }
        int start = off + len - 1 - s.length();
        for (int i = off; i < off + len - 1; i++) h[i] = '0';
        byte[] b = s.getBytes(UTF8);
        System.arraycopy(b, 0, h, Math.max(off, start), Math.min(b.length, len - 1));
        h[off + len - 1] = 0;
    }

    private static void finishHeader(byte[] h) {
        for (int i = 148; i < 156; i++) h[i] = ' ';
        long sum = 0;
        for (byte x : h) sum += x & 0xFF;
        String s = Long.toOctalString(sum);
        for (int i = 148; i < 155; i++) h[i] = '0';
        byte[] b = s.getBytes(UTF8);
        System.arraycopy(b, 0, h, 155 - b.length, b.length);
        h[155] = ' ';
    }

    static void gunzip(File gz, File out) throws IOException {
        try (InputStream in = new GZIPInputStream(new FileInputStream(gz));
             OutputStream os = new FileOutputStream(out)) {
            byte[] buf = new byte[65536]; int r;
            while ((r = in.read(buf)) != -1) os.write(buf, 0, r);
        }
    }

    static OutputStream gzipOut(OutputStream os) throws IOException {
        return new GZIPOutputStream(os, 65536);
    }

    static int readFully(InputStream in, byte[] b) throws IOException {
        int total = 0;
        while (total < b.length) {
            int r = in.read(b, total, b.length - total);
            if (r < 0) break;
            total += r;
        }
        return total;
    }

    static void skipFully(InputStream in, long n) throws IOException {
        long left = n;
        byte[] buf = new byte[8192];
        while (left > 0) {
            int r = in.read(buf, 0, (int) Math.min(buf.length, left));
            if (r < 0) throw new IOException("파일이 중간에 끊겼어요");
            left -= r;
        }
    }

    static void copyN(InputStream in, OutputStream os, long n) throws IOException {
        long left = n;
        byte[] buf = new byte[65536];
        while (left > 0) {
            int r = in.read(buf, 0, (int) Math.min(buf.length, left));
            if (r < 0) throw new IOException("파일이 중간에 끊겼어요");
            os.write(buf, 0, r);
            left -= r;
        }
    }
}
