package com.museedle.zipmoa;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;

import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/** 예약 자동 백업: 즐겨찾기 폴더를 ZIP으로 백업 폴더에 저장. */
public class BackupReceiver extends BroadcastReceiver {
    static final String ACTION = "com.museedle.zipmoa.BACKUP";

    static void schedule(Context ctx) { schedule(ctx, false); }

    /**
     * 예약 등록. forceReset이 아니면 이미 잡힌 미래 시각을 유지한다.
     * (예전엔 앱을 열거나 재부팅할 때마다 간격이 처음부터 다시 시작돼
     *  매일 백업이 영영 실행되지 않을 수 있었다.)
     */
    static void schedule(Context ctx, boolean forceReset) {
        SharedPreferences p = ctx.getSharedPreferences("zipmoa", Context.MODE_PRIVATE);
        long interval = p.getLong("backup_interval", 0);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = pending(ctx);
        am.cancel(pi);
        if (interval <= 0) {
            p.edit().remove("backup_next").apply();
            return;
        }
        long now = System.currentTimeMillis();
        long next = p.getLong("backup_next", 0);
        if (forceReset || next <= now) {
            next = now + interval;
            p.edit().putLong("backup_next", next).apply();
        }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
    }

    private static PendingIntent pending(Context ctx) {
        Intent i = new Intent(ctx, BackupReceiver.class).setAction(ACTION);
        return PendingIntent.getBroadcast(ctx, 7, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override public void onReceive(Context ctx, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) { schedule(ctx); return; }
        final PendingResult result = goAsync();
        new Thread(() -> {
            try {
                runBackup(ctx);
            } catch (Exception e) {
                // 조용히 실패만 반복하지 않도록 마지막 오류를 남긴다 (화면에 표시)
                ctx.getSharedPreferences("zipmoa", Context.MODE_PRIVATE).edit()
                        .putString("backup_last_error",
                                e.getMessage() == null ? "알 수 없는 오류" : e.getMessage())
                        .putLong("backup_last_error_at", System.currentTimeMillis())
                        .apply();
            }
            // 다음 예약은 간격 뒤로 (지난 backup_next를 그대로 두면 즉시 재실행 루프)
            schedule(ctx, true);
            result.finish();
        }).start();
    }

    static String runBackup(Context ctx) throws Exception {
        SharedPreferences p = ctx.getSharedPreferences("zipmoa", Context.MODE_PRIVATE);
        String srcS = p.getString("backup_src", "");
        String dstS = p.getString("backup_dst", "");
        if (srcS.isEmpty() || dstS.isEmpty()) throw new Exception("백업 폴더가 지정되지 않았어요");
        Uri src = Uri.parse(srcS), dst = Uri.parse(dstS);
        String dstId = DocumentsContract.getTreeDocumentId(dst);
        Uri dstDoc = DocumentsContract.buildDocumentUriUsingTree(dst, dstId);
        String name = "집모아백업-" + new SimpleDateFormat("yyyyMMdd-HHmm", Locale.KOREA)
                .format(new Date()) + ".zip";
        Uri out = DocumentsContract.createDocument(ctx.getContentResolver(), dstDoc,
                "application/zip", name);
        if (out == null) throw new Exception("백업 파일을 만들 수 없어요");
        int[] count = {0};
        int[] skipped = {0};
        try {
            try (OutputStream os = ctx.getContentResolver().openOutputStream(out);
                 ZipOutputStream zos = new ZipOutputStream(os)) {
                if (os == null) throw new Exception("백업 파일을 열 수 없어요");
                String rootId = DocumentsContract.getTreeDocumentId(src);
                walk(ctx, src, rootId, "", zos, count, skipped,
                        new java.util.HashSet<String>());
                zos.finish();
            }
            if (count[0] == 0) throw new Exception("백업할 파일이 없어요 (원본 폴더가 비었거나 권한이 풀렸어요)");
        } catch (Exception e) {
            // 반쪽짜리 백업이 완성본처럼 남지 않게 지운다
            try { DocumentsContract.deleteDocument(ctx.getContentResolver(), out); }
            catch (Exception ignored) {}
            throw e;
        }
        String actualName = name;
        try (android.database.Cursor c = ctx.getContentResolver().query(out,
                new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) actualName = c.getString(0);
        } catch (Exception ignored) {}
        p.edit().putLong("backup_last", System.currentTimeMillis())
                .putString("backup_last_name", actualName)
                .remove("backup_last_error").apply();
        return actualName + " (" + count[0] + "개"
                + (skipped[0] > 0 ? ", 못 읽은 파일 " + skipped[0] + "개" : "") + ")";
    }

    private static void walk(Context ctx, Uri tree, String parentId, String prefix,
                             ZipOutputStream zos, int[] count, int[] skipped,
                             java.util.Set<String> used) {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parentId);
        try (Cursor c = ctx.getContentResolver().query(children, new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE}, null, null, null)) {
            if (c == null) return;
            while (c.moveToNext()) {
                String id = c.getString(0), name = c.getString(1), mime = c.getString(2);
                String path = prefix.isEmpty() ? name : prefix + "/" + name;
                if (name == null || name.isEmpty()) { skipped[0]++; continue; }
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    // 빈 폴더도 보존
                    try {
                        if (used.add(path + "/")) {
                            zos.putNextEntry(new ZipEntry(path + "/"));
                            zos.closeEntry();
                        }
                    } catch (Exception ignored) {}
                    walk(ctx, tree, id, path, zos, count, skipped, used);
                } else {
                    // 같은 이름이 겹치면 (2)를 붙인다 (예전엔 중복 항목 예외로 조용히 빠졌다)
                    String entry = path; int n = 2;
                    while (!used.add(entry)) {
                        int dot = path.lastIndexOf('.');
                        int slash = path.lastIndexOf('/');
                        entry = dot > slash + 1
                                ? path.substring(0, dot) + " (" + n++ + ")" + path.substring(dot)
                                : path + " (" + n++ + ")";
                    }
                    try {
                        Uri doc = DocumentsContract.buildDocumentUriUsingTree(tree, id);
                        try (InputStream in = ctx.getContentResolver().openInputStream(doc)) {
                            if (in == null) throw new Exception("열 수 없음");
                            zos.putNextEntry(new ZipEntry(entry));
                            byte[] buf = new byte[65536]; int r;
                            while ((r = in.read(buf)) != -1) zos.write(buf, 0, r);
                            zos.closeEntry();
                        }
                        count[0]++;
                    } catch (Exception e) {
                        skipped[0]++;
                        try { zos.closeEntry(); } catch (Exception ignored) {}
                    }
                }
            }
        } catch (Exception ignored) {}
    }
}
