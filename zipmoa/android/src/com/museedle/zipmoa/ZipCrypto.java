package com.museedle.zipmoa;

/** 전통 ZIP 암호화(ZipCrypto) 스트림 암호. 표준 ZIP 도구와 호환. */
final class ZipCrypto {
    private static final int[] CRC_TABLE = new int[256];
    static {
        for (int i = 0; i < 256; i++) {
            int c = i;
            for (int k = 0; k < 8; k++) c = (c & 1) != 0 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
            CRC_TABLE[i] = c;
        }
    }
    static int crc32Update(int crc, int b) {
        return CRC_TABLE[(crc ^ b) & 0xFF] ^ (crc >>> 8);
    }

    private int key0 = 0x12345678, key1 = 0x23456789, key2 = 0x34567890;

    ZipCrypto(byte[] password) {
        for (byte b : password) updateKeys(b & 0xFF);
    }

    private void updateKeys(int b) {
        key0 = crc32Update(key0, b);
        key1 = (key1 + (key0 & 0xFF)) * 134775813 + 1;
        key2 = crc32Update(key2, (key1 >>> 24) & 0xFF);
    }

    private int magicByte() {
        int t = key2 | 2;
        return ((t * (t ^ 1)) >>> 8) & 0xFF;
    }

    int encryptByte(int plain) {
        int c = plain ^ magicByte();
        updateKeys(plain);
        return c;
    }

    int decryptByte(int cipher) {
        int p = cipher ^ magicByte();
        updateKeys(p);
        return p;
    }

    void encrypt(byte[] buf, int off, int len) {
        for (int i = off; i < off + len; i++) buf[i] = (byte) encryptByte(buf[i] & 0xFF);
    }

    void decrypt(byte[] buf, int off, int len) {
        for (int i = off; i < off + len; i++) buf[i] = (byte) decryptByte(buf[i] & 0xFF);
    }
}
