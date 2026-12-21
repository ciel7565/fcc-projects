package com.museedle.zipmoa;

import java.io.*;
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
            byte[] m = new byte[7]; int n = in.read(m);
            return n == 7 && m[0] == 'R' && m[1] == 'a' && m[2] == 'r' && m[3] == '!';
        } catch (Exception e) { return false; }
    }

    static boolean is7z(File f) {
        try (InputStream in = new FileInputStream(f)) {
            byte[] m = new byte[6]; int n = in.read(m);
            return n == 6 && m[0] == '7' && m[1] == 'z' && (m[2] & 0xFF) == 0xBC
                    && (m[3] & 0xFF) == 0xAF && (m[4] & 0xFF) == 0x27 && (m[5] & 0xFF) == 0x1C;
        } catch (Exception e) { return false; }
    }

    static boolean isTar(File f) {
        try (RandomAccessFile r = new RandomAccessFile(f, "r")) {
            if (r.length() < 512) return false;
            byte[] h = new byte[512]; r.readFully(h);
            // ustar magic 또는 체크섬 검증
            String magic = new String(h, 257, 5, UTF8);
            if (magic.startsWith("ustar")) return true;
            long stored = parseOctal(h, 148, 8);
            long sum = 0;
            for (int i = 0; i < 512; i++) sum += (i >= 148 && i < 156) ? ' ' : (h[i] & 0xFF);
            return stored > 0 && stored == sum;
        } catch (Exception e) { return false; }
    }

    private static long parseOctal(byte[] b, int off, int len) {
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
        return new String(b, off, end - off, UTF8).trim();
    }

    /** TAR를 읽어 항목 목록을 만들고, 파일 내용은 extractDir/인덱스 로 풀어 둔다. */
    static List<EncryptedZip.EntryInfo> listTar(File tar, File extractDir) throws IOException {
        extractDir.mkdirs();
        List<EncryptedZip.EntryInfo> out = new ArrayList<>();
        try (InputStream in = new BufferedInputStream(new FileInputStream(tar))) {
            byte[] h = new byte[512];
            int index = 0;
            String longName = null;
            while (true) {
                int read = readFully(in, h);
                if (read < 512) break;
                boolean zero = true;
                for (byte x : h) if (x != 0) { zero = false; break; }
                if (zero) break;
                String name = str(h, 0, 100);
                String prefix = str(h, 345, 155);
                if (!prefix.isEmpty()) name = prefix + "/" + name;
                long size = parseOctal(h, 124, 12);
                char type = (char) h[156];
                long padded = ((size + 511) / 512) * 512;
                if (type == 'L') { // GNU longname
                    byte[] nb = new byte[(int) size];
                    readFully(in, nb);
                    skipFully(in, padded - size);
                    longName = new String(nb, UTF8).trim();
                    continue;
                }
                if (longName != null) { name = longName; longName = null; }
                EncryptedZip.EntryInfo e = new EncryptedZip.EntryInfo();
                e.name = name;
                e.size = size;
                e.compressedSize = size;
                e.directory = type == '5' || name.endsWith("/");
                e.method = 0;
                e.localOffset = index;
                if (!e.directory && (type == '0' || type == 0)) {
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

    static void writeTarEntry(OutputStream os, String name, long size, InputStream in)
            throws IOException {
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
            nb = java.util.Arrays.copyOf(nb, 100);
        }
        System.arraycopy(nb, 0, h, 0, Math.min(nb.length, 100));
        putOctal(h, 100, 8, 0644);
        putOctal(h, 108, 8, 0);
        putOctal(h, 116, 8, 0);
        putOctal(h, 124, 12, size);
        putOctal(h, 136, 12, System.currentTimeMillis() / 1000);
        h[156] = '0';
        putStr(h, 257, 6, "ustar");
        putStr(h, 263, 2, "00");
        finishHeader(h);
        os.write(h);
        copyN(in, os, size);
        pad(os, size);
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
            while ((r = in.read(buf)) > 0) os.write(buf, 0, r);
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
            if (r < 0) break;
            left -= r;
        }
    }

    static void copyN(InputStream in, OutputStream os, long n) throws IOException {
        long left = n;
        byte[] buf = new byte[65536];
        while (left > 0) {
            int r = in.read(buf, 0, (int) Math.min(buf.length, left));
            if (r < 0) break;
            os.write(buf, 0, r);
            left -= r;
        }
    }
}
