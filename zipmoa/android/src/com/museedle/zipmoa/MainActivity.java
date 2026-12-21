package com.museedle.zipmoa;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Enumeration;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.zip.Deflater;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import java.util.zip.ZipOutputStream;

/** 집모아 ZIP — ZIP 만들기 / 압축 풀기 (SAF 기반, 한국어 UI) */
public class MainActivity extends Activity {
    static final int REQ_PICK_FILES = 1, REQ_CREATE_ZIP = 2, REQ_PICK_ZIP = 3,
            REQ_PICK_TREE = 4, REQ_EXTRACT_ONE = 5;

    boolean dark;
    int bg, card, fg, sub, accent;
    LinearLayout root;
    TextView statusView, pickedInfo, zipInfo;
    ListView pickedList, entryList, historyList;
    Spinner levelSpinner;
    ProgressBar progress;

    final List<Uri> picked = new ArrayList<>();
    final List<String> pickedNames = new ArrayList<>();
    final List<Long> pickedSizes = new ArrayList<>();

    Uri zipUri;
    String zipName = "";
    File zipTemp;
    final List<ZipEntry> entries = new ArrayList<>();
    ZipEntry pendingEntry;

    SharedPreferences prefs;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("zipmoa", MODE_PRIVATE);
        dark = prefs.getBoolean("dark", false);
        buildUi();
        Intent in = getIntent();
        if (in != null && Intent.ACTION_VIEW.equals(in.getAction()) && in.getData() != null) {
            openZip(in.getData());
        }
    }

    int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density); }

    TextView tv(String s, float size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s); t.setTextSize(size); t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    Button btn(String s, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(s); b.setTextSize(15); b.setAllCaps(false);
        b.setTextColor(Color.WHITE); b.setBackgroundColor(accent);
        b.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(52));
        lp.setMargins(0, dp(6), 0, dp(6));
        b.setLayoutParams(lp);
        return b;
    }

    LinearLayout section(String title) {
        LinearLayout s = new LinearLayout(this);
        s.setOrientation(LinearLayout.VERTICAL);
        s.setBackgroundColor(card);
        s.setPadding(dp(16), dp(14), dp(16), dp(14));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(dp(14), dp(8), dp(14), dp(8));
        s.setLayoutParams(lp);
        s.addView(tv(title, 18, fg, true));
        root.addView(s);
        return s;
    }

    void buildUi() {
        bg = dark ? Color.parseColor("#121218") : Color.parseColor("#F4F3FA");
        card = dark ? Color.parseColor("#1E1E28") : Color.WHITE;
        fg = dark ? Color.parseColor("#F0EFF6") : Color.parseColor("#1B1A26");
        sub = dark ? Color.parseColor("#A7A5B8") : Color.parseColor("#66637A");
        accent = Color.parseColor("#5B4BD6");

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(bg);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(0, dp(18), 0, dp(28));
        scroll.addView(root);

        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setPadding(dp(18), 0, dp(18), dp(4));
        TextView title = tv("집모아 ZIP", 26, fg, true);
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        head.addView(title);
        Button darkBtn = new Button(this);
        darkBtn.setText(dark ? "밝게" : "어둡게");
        darkBtn.setAllCaps(false);
        darkBtn.setOnClickListener(v -> {
            dark = !dark;
            prefs.edit().putBoolean("dark", dark).apply();
            buildUi(); refreshLists();
        });
        head.addView(darkBtn);
        root.addView(head);
        TextView desc = tv("파일을 모아 ZIP으로 만들고, ZIP을 풀어 꺼내요.", 14, sub, false);
        desc.setPadding(dp(18), 0, dp(18), dp(6));
        root.addView(desc);

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setIndeterminate(true);
        progress.setVisibility(View.GONE);
        root.addView(progress);

        statusView = tv("", 14, accent, true);
        statusView.setPadding(dp(18), dp(4), dp(18), dp(4));
        root.addView(statusView);

        // 만들기
        LinearLayout make = section("ZIP 만들기");
        make.addView(btn("파일 고르기 (여러 개 가능)", v -> pickFiles()));
        pickedInfo = tv("고른 파일 없음", 14, sub, false);
        make.addView(pickedInfo);
        pickedList = new ListView(this);
        pickedList.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(150)));
        pickedList.setOnItemClickListener((p, v, pos, id) -> {
            new AlertDialog.Builder(this).setTitle(pickedNames.get(pos))
                    .setMessage("이 파일을 목록에서 뺄까요?")
                    .setPositiveButton("빼기", (d, w) -> {
                        picked.remove(pos); pickedNames.remove(pos); pickedSizes.remove(pos);
                        refreshLists();
                    }).setNegativeButton("취소", null).show();
        });
        make.addView(pickedList);
        make.addView(tv("압축 정도", 14, fg, true));
        levelSpinner = new Spinner(this);
        levelSpinner.setAdapter(new ArrayAdapter<>(this,
                android.R.layout.simple_spinner_dropdown_item,
                new String[]{"빠르게 (낮은 압축)", "보통", "최대 압축 (느림)", "압축 없이 묶기만"}));
        levelSpinner.setSelection(prefs.getInt("level", 1));
        make.addView(levelSpinner);
        make.addView(btn("ZIP으로 저장하기", v -> createZip()));
        make.addView(tv("비밀번호 ZIP은 아직 지원하지 않아요.", 12, sub, false));

        // 풀기
        LinearLayout open = section("ZIP 압축 풀기");
        open.addView(btn("ZIP 파일 고르기", v -> pickZip()));
        zipInfo = tv("고른 ZIP 없음", 14, sub, false);
        open.addView(zipInfo);
        entryList = new ListView(this);
        entryList.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(220)));
        entryList.setOnItemClickListener((p, v, pos, id) -> {
            ZipEntry e = entries.get(pos);
            if (e.isDirectory()) { toast("폴더예요"); return; }
            pendingEntry = e;
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            i.putExtra(Intent.EXTRA_TITLE, new File(e.getName()).getName());
            startActivityForResult(i, REQ_EXTRACT_ONE);
        });
        open.addView(entryList);
        open.addView(tv("항목을 누르면 그 파일만 꺼내요.", 12, sub, false));
        open.addView(btn("전부 풀기 (폴더 고르기)", v -> {
            if (zipTemp == null) { toast("먼저 ZIP 파일을 골라 주세요"); return; }
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            startActivityForResult(i, REQ_PICK_TREE);
        }));

        // 기록
        LinearLayout hist = section("최근 작업");
        historyList = new ListView(this);
        historyList.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(160)));
        hist.addView(historyList);
        hist.addView(btn("기록 지우기", v -> {
            prefs.edit().remove("history").apply(); refreshLists();
        }));

        setContentView(scroll);
        refreshLists();
    }

    void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }
    void status(String s) { runOnUiThread(() -> statusView.setText(s)); }
    void busy(boolean on) { runOnUiThread(() -> progress.setVisibility(on ? View.VISIBLE : View.GONE)); }

    static String fmtSize(long n) {
        if (n < 0) return "?";
        if (n < 1024) return n + " B";
        if (n < 1024 * 1024) return String.format(Locale.KOREA, "%.1f KB", n / 1024.0);
        if (n < 1024L * 1024 * 1024) return String.format(Locale.KOREA, "%.1f MB", n / 1048576.0);
        return String.format(Locale.KOREA, "%.2f GB", n / 1073741824.0);
    }

    String[] nameSize(Uri uri) {
        String name = "파일"; long size = -1;
        try (Cursor c = getContentResolver().query(uri,
                new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int ni = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                int si = c.getColumnIndex(OpenableColumns.SIZE);
                if (ni >= 0 && !c.isNull(ni)) name = c.getString(ni);
                if (si >= 0 && !c.isNull(si)) size = c.getLong(si);
            }
        } catch (Exception ignored) {}
        return new String[]{name, String.valueOf(size)};
    }

    void refreshLists() {
        if (pickedList == null) return;
        List<String> rows = new ArrayList<>();
        long total = 0;
        for (int i = 0; i < pickedNames.size(); i++) {
            rows.add(pickedNames.get(i) + "  ·  " + fmtSize(pickedSizes.get(i)));
            if (pickedSizes.get(i) > 0) total += pickedSizes.get(i);
        }
        pickedList.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_list_item_1, rows));
        pickedInfo.setText(picked.isEmpty() ? "고른 파일 없음"
                : picked.size() + "개 · 합계 " + fmtSize(total));

        List<String> erows = new ArrayList<>();
        for (ZipEntry e : entries) {
            erows.add((e.isDirectory() ? "📁 " : "📄 ") + e.getName()
                    + (e.isDirectory() ? "" : "  ·  " + fmtSize(e.getSize())));
        }
        entryList.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_list_item_1, erows));
        zipInfo.setText(zipUri == null ? "고른 ZIP 없음"
                : zipName + " · 항목 " + entries.size() + "개");

        String h = prefs.getString("history", "");
        List<String> hrows = new ArrayList<>();
        if (!h.isEmpty()) for (String line : h.split("\n")) if (!line.isEmpty()) hrows.add(line);
        historyList.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_list_item_1, hrows));
    }

    void addHistory(String what) {
        String time = new SimpleDateFormat("MM-dd HH:mm", Locale.KOREA).format(new Date());
        String h = time + "  " + what + "\n" + prefs.getString("history", "");
        String[] lines = h.split("\n");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < Math.min(lines.length, 30); i++) sb.append(lines[i]).append("\n");
        prefs.edit().putString("history", sb.toString()).apply();
        runOnUiThread(this::refreshLists);
    }

    void pickFiles() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        startActivityForResult(i, REQ_PICK_FILES);
    }

    void pickZip() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                "application/zip", "application/x-zip-compressed", "application/octet-stream"});
        startActivityForResult(i, REQ_PICK_ZIP);
    }

    void createZip() {
        if (picked.isEmpty()) { toast("먼저 파일을 골라 주세요"); return; }
        prefs.edit().putInt("level", levelSpinner.getSelectedItemPosition()).apply();
        String base = pickedNames.size() == 1
                ? pickedNames.get(0).replaceFirst("\\.[^.]+$", "") : "모음";
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("application/zip");
        i.putExtra(Intent.EXTRA_TITLE, base + ".zip");
        startActivityForResult(i, REQ_CREATE_ZIP);
    }

    int levelValue() {
        switch (levelSpinner.getSelectedItemPosition()) {
            case 0: return Deflater.BEST_SPEED;
            case 2: return Deflater.BEST_COMPRESSION;
            case 3: return Deflater.NO_COMPRESSION;
            default: return Deflater.DEFAULT_COMPRESSION;
        }
    }

    void writeZip(Uri out) {
        busy(true); status("ZIP 만드는 중…");
        new Thread(() -> {
            try (OutputStream os = getContentResolver().openOutputStream(out);
                 ZipOutputStream zos = new ZipOutputStream(os)) {
                zos.setLevel(levelValue());
                Set<String> used = new HashSet<>();
                byte[] buf = new byte[65536];
                for (int i = 0; i < picked.size(); i++) {
                    String name = pickedNames.get(i);
                    String entryName = name;
                    int n = 2;
                    while (!used.add(entryName)) {
                        int dot = name.lastIndexOf('.');
                        entryName = dot > 0 ? name.substring(0, dot) + " (" + n++ + ")" + name.substring(dot)
                                : name + " (" + n++ + ")";
                    }
                    status("넣는 중: " + name);
                    zos.putNextEntry(new ZipEntry(entryName));
                    try (InputStream in = getContentResolver().openInputStream(picked.get(i))) {
                        int r; while ((r = in.read(buf)) > 0) zos.write(buf, 0, r);
                    }
                    zos.closeEntry();
                }
                zos.finish();
                String outName = nameSize(out)[0];
                status("완료: " + outName);
                addHistory("ZIP 만듦 · " + outName + " · 파일 " + picked.size() + "개");
            } catch (Exception e) {
                status("실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void openZip(Uri uri) {
        busy(true); status("ZIP 여는 중…");
        new Thread(() -> {
            try {
                File tmp = new File(getCacheDir(), "opened.zip");
                try (InputStream in = getContentResolver().openInputStream(uri);
                     OutputStream os = new FileOutputStream(tmp)) {
                    byte[] buf = new byte[65536]; int r;
                    while ((r = in.read(buf)) > 0) os.write(buf, 0, r);
                }
                List<ZipEntry> list = new ArrayList<>();
                try (ZipFile zf = new ZipFile(tmp)) {
                    Enumeration<? extends ZipEntry> en = zf.entries();
                    while (en.hasMoreElements()) list.add(en.nextElement());
                }
                zipUri = uri; zipTemp = tmp;
                zipName = nameSize(uri)[0];
                entries.clear(); entries.addAll(list);
                status("열었어요: " + zipName + " (" + list.size() + "개)");
                runOnUiThread(this::refreshLists);
            } catch (Exception e) {
                status("ZIP을 열 수 없어요: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    // Zip Slip 방지: 항목 이름이 폴더 밖으로 나가지 않게 정리
    static String safeName(String name) {
        String n = name.replace('\\', '/');
        while (n.startsWith("/") || n.startsWith("../")) n = n.substring(n.indexOf('/') + 1);
        return n.replace("/../", "/");
    }

    void extractAll(Uri treeUri) {
        busy(true); status("압축 푸는 중…");
        new Thread(() -> {
            int done = 0;
            try (ZipFile zf = new ZipFile(zipTemp)) {
                String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri treeDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, treeDocId);
                Enumeration<? extends ZipEntry> en = zf.entries();
                while (en.hasMoreElements()) {
                    ZipEntry e = en.nextElement();
                    String path = safeName(e.getName());
                    if (path.isEmpty()) continue;
                    String[] parts = path.split("/");
                    Uri parent = treeDocUri;
                    int dirCount = e.isDirectory() ? parts.length : parts.length - 1;
                    for (int i = 0; i < dirCount; i++) {
                        if (parts[i].isEmpty()) continue;
                        Uri found = findChild(treeUri, parent, parts[i]);
                        parent = found != null ? found : DocumentsContract.createDocument(
                                getContentResolver(), parent,
                                DocumentsContract.Document.MIME_TYPE_DIR, parts[i]);
                    }
                    if (e.isDirectory()) continue;
                    String fileName = parts[parts.length - 1];
                    Uri doc = DocumentsContract.createDocument(getContentResolver(), parent,
                            "application/octet-stream", fileName);
                    if (doc == null) continue;
                    status("꺼내는 중: " + path);
                    try (InputStream in = zf.getInputStream(e);
                         OutputStream os = getContentResolver().openOutputStream(doc)) {
                        byte[] buf = new byte[65536]; int r;
                        while ((r = in.read(buf)) > 0) os.write(buf, 0, r);
                    }
                    done++;
                }
                status("전부 풀었어요: 파일 " + done + "개");
                addHistory("압축 풀음 · " + zipName + " · 파일 " + done + "개");
            } catch (Exception e) {
                status("풀기 실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    Uri findChild(Uri treeUri, Uri parentDocUri, String name) {
        String parentId = DocumentsContract.getDocumentId(parentDocUri);
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentId);
        try (Cursor c = getContentResolver().query(children, new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            if (c != null) while (c.moveToNext()) {
                if (name.equals(c.getString(1)))
                    return DocumentsContract.buildDocumentUriUsingTree(treeUri, c.getString(0));
            }
        } catch (Exception ignored) {}
        return null;
    }

    void extractOne(Uri out) {
        busy(true); status("꺼내는 중…");
        new Thread(() -> {
            try (ZipFile zf = new ZipFile(zipTemp);
                 InputStream in = zf.getInputStream(pendingEntry);
                 OutputStream os = getContentResolver().openOutputStream(out)) {
                byte[] buf = new byte[65536]; int r;
                while ((r = in.read(buf)) > 0) os.write(buf, 0, r);
                status("꺼냈어요: " + new File(pendingEntry.getName()).getName());
                addHistory("파일 꺼냄 · " + pendingEntry.getName());
            } catch (Exception e) {
                status("꺼내기 실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (res != RESULT_OK || data == null) return;
        switch (req) {
            case REQ_PICK_FILES: {
                List<Uri> uris = new ArrayList<>();
                ClipData clip = data.getClipData();
                if (clip != null) for (int i = 0; i < clip.getItemCount(); i++)
                    uris.add(clip.getItemAt(i).getUri());
                else if (data.getData() != null) uris.add(data.getData());
                for (Uri u : uris) {
                    String[] ns = nameSize(u);
                    picked.add(u); pickedNames.add(ns[0]);
                    pickedSizes.add(Long.parseLong(ns[1]));
                }
                refreshLists();
                break;
            }
            case REQ_CREATE_ZIP: if (data.getData() != null) writeZip(data.getData()); break;
            case REQ_PICK_ZIP: if (data.getData() != null) openZip(data.getData()); break;
            case REQ_PICK_TREE: if (data.getData() != null) extractAll(data.getData()); break;
            case REQ_EXTRACT_ONE: if (data.getData() != null && pendingEntry != null)
                extractOne(data.getData()); break;
        }
    }
}
