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

    static void schedule(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences("zipmoa", Context.MODE_PRIVATE);
        long interval = p.getLong("backup_interval", 0);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = pending(ctx);
        am.cancel(pi);
        if (interval <= 0) return;
        long next = System.currentTimeMillis() + interval;
        p.edit().putLong("backup_next", next).apply();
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
            try { runBackup(ctx); } catch (Exception ignored) {}
            schedule(ctx);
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
        try (OutputStream os = ctx.getContentResolver().openOutputStream(out);
             ZipOutputStream zos = new ZipOutputStream(os)) {
            String rootId = DocumentsContract.getTreeDocumentId(src);
            walk(ctx, src, rootId, "", zos, count);
            zos.finish();
        }
        p.edit().putLong("backup_last", System.currentTimeMillis())
                .putString("backup_last_name", name).apply();
        return name + " (" + count[0] + "개)";
    }

    private static void walk(Context ctx, Uri tree, String parentId, String prefix,
                             ZipOutputStream zos, int[] count) {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parentId);
        try (Cursor c = ctx.getContentResolver().query(children, new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE}, null, null, null)) {
            if (c == null) return;
            while (c.moveToNext()) {
                String id = c.getString(0), name = c.getString(1), mime = c.getString(2);
                String path = prefix.isEmpty() ? name : prefix + "/" + name;
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    walk(ctx, tree, id, path, zos, count);
                } else {
                    try {
                        zos.putNextEntry(new ZipEntry(path));
                        Uri doc = DocumentsContract.buildDocumentUriUsingTree(tree, id);
                        try (InputStream in = ctx.getContentResolver().openInputStream(doc)) {
                            byte[] buf = new byte[65536]; int r;
                            while ((r = in.read(buf)) > 0) zos.write(buf, 0, r);
                        }
                        zos.closeEntry();
                        count[0]++;
                    } catch (Exception ignored) {}
                }
            }
        } catch (Exception ignored) {}
    }
}
