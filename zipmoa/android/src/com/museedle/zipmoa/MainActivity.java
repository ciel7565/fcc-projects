package com.museedle.zipmoa;

import android.animation.ObjectAnimator;
import android.animation.ValueAnimator;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.DecelerateInterpolator;
import android.view.animation.OvershootInterpolator;
import android.widget.ArrayAdapter;
import android.widget.BaseAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.zip.Deflater;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import java.util.zip.ZipOutputStream;
import java.security.MessageDigest;
import android.content.ClipboardManager;

/**
 * 집모아 ZIP 1.2.1 — 실사 질감 디자인 + 모션그래픽 + 비밀번호 ZIP 등 전부.
 * SAF 기반, 한국어 UI.
 */
public class MainActivity extends Activity {
    static final int REQ_PICK_FILES = 1, REQ_CREATE_ZIP = 2, REQ_PICK_ZIP = 3,
            REQ_PICK_TREE = 4, REQ_EXTRACT_ONE = 5, REQ_PICK_FOLDER = 6,
            REQ_PICK_MULTI_ZIP = 7, REQ_BATCH_TREE = 8, REQ_SPLIT_FILE = 9,
            REQ_SPLIT_TREE = 10, REQ_MERGE_PARTS = 11, REQ_MERGE_OUT = 12,
            REQ_HASH_FILE = 13, REQ_FAV_FOLDER = 14, REQ_BACKUP_DST = 15;

    boolean dark;
    int bgTop, bgBottom, card, fg, sub, accent, accent2;
    LinearLayout root;
    FrameLayout frame;
    ConfettiView confetti;
    TextView statusView, pickedInfo, zipInfo, percentView, statsView;
    ListView pickedList, entryList, historyList;
    Spinner levelSpinner, sortSpinner;
    ProgressBar progress;
    EditText searchBox, passwordBox, openPasswordBox;
    CheckBox usePassword;
    ChartView chart;

    static final class Picked { Uri uri; String name; String entryName; long size; }
    final List<Picked> picked = new ArrayList<>();

    Uri zipUri; String zipName = ""; File zipTemp;
    final List<EncryptedZip.EntryInfo> entries = new ArrayList<>();
    final List<EncryptedZip.EntryInfo> shownEntries = new ArrayList<>();
    EncryptedZip.EntryInfo pendingEntry;
    final List<Uri> batchZips = new ArrayList<>();
    Uri lastCreatedZip;

    SharedPreferences prefs;
    String archiveKind = "zip"; File extractDir;
    int openGeneration;
    Spinner formatSpinner, backupSpinner;
    ListView favList, recentList;
    Uri splitSource; long splitSize; List<Uri> mergeParts = new ArrayList<>();
    boolean english; float fontScale = 1f; boolean contrast;
    static final int[][] THEMES = {
        {0xFF5B4BD6, 0xFF0E7C86}, {0xFF0E7C86, 0xFF2EC4B6},
        {0xFFFF8A3D, 0xFFFF5E7A}, {0xFF3D8BFF, 0xFF5B4BD6},
        {0xFFFF6B9D, 0xFFB388FF}};
    String t(String ko, String en) { return english ? en : ko; }
    final List<ValueAnimator> animators = new ArrayList<>();

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("zipmoa", MODE_PRIVATE);
        dark = prefs.getBoolean("dark", true);
        english = prefs.getBoolean("english", false);
        fontScale = prefs.getFloat("fontScale", 1f);
        contrast = prefs.getBoolean("contrast", false);
        buildUi();
        handleIntent(getIntent());
    }

    @Override protected void onNewIntent(Intent in) {
        super.onNewIntent(in); setIntent(in); handleIntent(in);
    }

    /** 위젯·파일 열기·공유받기. 이미 실행 중(singleTask)일 때도 처리한다. */
    void handleIntent(Intent in) {
        if (in == null) return;
        String a = in.getStringExtra("widget_action");
        if (a != null) {
            in.removeExtra("widget_action"); // 재생성 때 피커가 다시 뜨지 않게
            if ("make".equals(a)) pickFiles();
            else if ("open".equals(a)) pickZip();
            return;
        }
        if (Intent.ACTION_VIEW.equals(in.getAction()) && in.getData() != null)
            openZip(in.getData());
        else if (Intent.ACTION_SEND.equals(in.getAction())) {
            Uri u = in.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) addPicked(u, null);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(in.getAction())) {
            ArrayList<Uri> us = in.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (us != null) for (Uri u : us) addPicked(u, null);
        }
    }
    boolean persist(Uri u) {
        try { getContentResolver().takePersistableUriPermission(u,
                Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            return true; }
        catch (Exception e) {
            try { getContentResolver().takePersistableUriPermission(u,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION); return true; }
            catch (Exception ignored) { return false; }
        }
    }
    @Override protected void onDestroy() {
        for (ValueAnimator a : animators) a.cancel();
        super.onDestroy();
    }

    int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density); }

    // ---------- 디자인 헬퍼 ----------
    GradientDrawable grad(int c1, int c2, float radius) {
        GradientDrawable g = new GradientDrawable(
                GradientDrawable.Orientation.TL_BR, new int[]{c1, c2});
        g.setCornerRadius(dp((int) radius));
        return g;
    }

    TextView tv(String s, float size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s); t.setTextSize(size * fontScale); t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    Button btn(String s, int c1, int c2, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(s); b.setTextSize(16); b.setAllCaps(false);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setTextColor(Color.WHITE);
        b.setBackground(grad(c1, c2, 16));
        b.setElevation(dp(4));
        b.setContentDescription(s);
        b.setOnClickListener(l);
        b.setOnTouchListener((v, e) -> {
            if (e.getAction() == MotionEvent.ACTION_DOWN)
                v.animate().scaleX(0.96f).scaleY(0.96f).setDuration(90).start();
            else if (e.getAction() == MotionEvent.ACTION_UP || e.getAction() == MotionEvent.ACTION_CANCEL)
                v.animate().scaleX(1f).scaleY(1f).setDuration(160)
                        .setInterpolator(new OvershootInterpolator(2f)).start();
            return false;
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(56));
        lp.setMargins(0, dp(6), 0, dp(6));
        b.setLayoutParams(lp);
        return b;
    }

    LinearLayout section(String emoji, String title) {
        LinearLayout s = new LinearLayout(this);
        s.setOrientation(LinearLayout.VERTICAL);
        int c1 = dark ? Color.parseColor("#23232F") : Color.WHITE;
        int c2 = dark ? Color.parseColor("#191922") : Color.parseColor("#F1EFFF");
        s.setBackground(grad(c1, c2, 22));
        s.setElevation(dp(6));
        s.setPadding(dp(18), dp(16), dp(18), dp(16));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(dp(14), dp(8), dp(14), dp(8));
        s.setLayoutParams(lp);
        TextView t = tv(emoji + "  " + title, 20, fg, true);
        s.addView(t);
        root.addView(s);
        // 등장 모션
        s.setAlpha(0f); s.setTranslationY(dp(36));
        s.animate().alpha(1f).translationY(0).setDuration(520)
                .setStartDelay(80L * root.getChildCount())
                .setInterpolator(new DecelerateInterpolator()).start();
        // 3D 틸트 (터치 위치 따라 기울기)
        s.setOnTouchListener((v, e) -> {
            if (e.getAction() == MotionEvent.ACTION_MOVE) {
                float rx = (e.getY() / v.getHeight() - 0.5f) * -4f;
                float ry = (e.getX() / v.getWidth() - 0.5f) * 4f;
                v.setRotationX(rx); v.setRotationY(ry);
                v.setCameraDistance(dp(1400));
            } else if (e.getAction() == MotionEvent.ACTION_UP
                    || e.getAction() == MotionEvent.ACTION_CANCEL) {
                v.animate().rotationX(0).rotationY(0).setDuration(300).start();
            }
            return false;
        });
        return s;
    }

    EditText input(String hint, boolean password) {
        EditText e = new EditText(this);
        e.setHint(hint); e.setTextSize(15); e.setTextColor(fg);
        e.setHintTextColor(sub);
        e.setBackground(grad(dark ? Color.parseColor("#2C2C3A") : Color.parseColor("#EDEBFF"),
                dark ? Color.parseColor("#24242F") : Color.parseColor("#E2DEFF"), 14));
        e.setPadding(dp(14), dp(12), dp(14), dp(12));
        if (password) e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.setMargins(0, dp(6), 0, dp(6));
        e.setLayoutParams(lp);
        return e;
    }

    // ---------- 히어로 (실사 질감 + 3D 큐브 + 파티클) ----------
    final class HeroView extends View {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float angle; final float[][] dots = new float[42][4]; final Random rnd = new Random(7);
        HeroView() {
            super(MainActivity.this);
            for (int i = 0; i < dots.length; i++) {
                dots[i][0] = rnd.nextFloat(); dots[i][1] = rnd.nextFloat();
                dots[i][2] = 1 + rnd.nextFloat() * 3; dots[i][3] = rnd.nextFloat() * 6.28f;
            }
            ValueAnimator a = ValueAnimator.ofFloat(0, 1);
            a.setDuration(24000); a.setRepeatCount(ValueAnimator.INFINITE);
            a.addUpdateListener(v -> { angle = (float) v.getAnimatedValue() * 6.283f; invalidate(); });
            a.start(); animators.add(a);
        }
        @Override protected void onDraw(Canvas c) {
            int w = getWidth(), h = getHeight();
            // 사진 그레이딩 느낌 배경: 딥 그라데이션 + 빛 번짐 + 비네트
            p.setShader(new LinearGradient(0, 0, w, h,
                    new int[]{Color.parseColor("#2B1B69"), Color.parseColor("#5B4BD6"),
                            Color.parseColor("#0E7C86")}, null, Shader.TileMode.CLAMP));
            c.drawRect(0, 0, w, h, p);
            p.setShader(new RadialGradient(w * 0.78f, h * 0.2f, w * 0.55f,
                    Color.argb(150, 255, 214, 140), Color.TRANSPARENT, Shader.TileMode.CLAMP));
            c.drawRect(0, 0, w, h, p);
            p.setShader(new RadialGradient(w / 2f, h / 2f, w * 0.75f,
                    Color.TRANSPARENT, Color.argb(120, 0, 0, 20), Shader.TileMode.CLAMP));
            c.drawRect(0, 0, w, h, p);
            p.setShader(null);
            // 떠다니는 파티클
            for (float[] d : dots) {
                float x = d[0] * w + (float) Math.sin(angle * 2 + d[3]) * dp(10);
                float y = d[1] * h + (float) Math.cos(angle * 1.6 + d[3]) * dp(8);
                p.setColor(Color.argb(90 + (int) (70 * Math.sin(angle * 3 + d[3])), 255, 240, 200));
                c.drawCircle(x, y, d[2] * getResources().getDisplayMetrics().density, p);
            }
            // 3D 큐브 (ZIP 상자)
            float cx = w * 0.5f, cy = h * 0.52f, s = dp(52);
            float[][] vtx = {{-1,-1,-1},{1,-1,-1},{1,1,-1},{-1,1,-1},{-1,-1,1},{1,-1,1},{1,1,1},{-1,1,1}};
            int[][] faces = {{0,1,2,3},{4,5,6,7},{0,1,5,4},{2,3,7,6},{1,2,6,5},{0,3,7,4}};
            int[] faceColors = {0xFF7C6CF0, 0xFF4B3BC4, 0xFF9D8FFF, 0xFF372A8F, 0xFF2EC4B6, 0xFF17877C};
            float cosY = (float) Math.cos(angle), sinY = (float) Math.sin(angle);
            float cosX = (float) Math.cos(angle * 0.7), sinX = (float) Math.sin(angle * 0.7);
            float[][] proj = new float[8][3];
            for (int i = 0; i < 8; i++) {
                float x = vtx[i][0], y = vtx[i][1], z = vtx[i][2];
                float x1 = x * cosY + z * sinY, z1 = -x * sinY + z * cosY;
                float y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX;
                float scale = s * 3.2f / (3.2f + z2);
                proj[i][0] = cx + x1 * scale;
                proj[i][1] = cy + y2 * scale + (float) Math.sin(angle * 2) * dp(5);
                proj[i][2] = z2;
            }
            Integer[] order = {0,1,2,3,4,5};
            java.util.Arrays.sort(order, (a, b) -> {
                float za = 0, zb = 0;
                for (int k : faces[a]) za += proj[k][2];
                for (int k : faces[b]) zb += proj[k][2];
                return Float.compare(zb, za);
            });
            android.graphics.Path path = new android.graphics.Path();
            for (int fi : order) {
                path.reset();
                for (int k = 0; k < 4; k++) {
                    float[] pt = proj[faces[fi][k]];
                    if (k == 0) path.moveTo(pt[0], pt[1]); else path.lineTo(pt[0], pt[1]);
                }
                path.close();
                p.setStyle(Paint.Style.FILL);
                p.setColor(faceColors[fi]); p.setAlpha(235);
                c.drawPath(path, p);
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(dp(2));
                p.setColor(Color.argb(180, 255, 255, 255));
                c.drawPath(path, p);
            }
            // 지퍼 이빨 라인 (움직이는 점선)
            p.setStyle(Paint.Style.FILL);
            for (int i = 0; i < 16; i++) {
                float t = i / 15f;
                float x = dp(24) + t * (w - dp(48));
                float y = h - dp(18) + (float) Math.sin(angle * 4 + t * 9) * dp(3);
                p.setColor(i % 2 == 0 ? Color.parseColor("#FFD166") : Color.WHITE);
                c.drawRoundRect(new RectF(x - dp(5), y - dp(4), x + dp(5), y + dp(4)), dp(3), dp(3), p);
            }
        }
    }

    final class ConfettiView extends View {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        final List<float[]> parts = new ArrayList<>();
        final Random rnd = new Random();
        long startAt;
        ConfettiView() { super(MainActivity.this); setVisibility(GONE); }
        void burst() {
            parts.clear();
            int[] colors = {0xFFFFD166, 0xFF5B4BD6, 0xFF2EC4B6, 0xFFFF6B9D, 0xFFFFFFFF};
            for (int i = 0; i < 130; i++) {
                parts.add(new float[]{rnd.nextFloat(), -0.05f - rnd.nextFloat() * 0.3f,
                        (rnd.nextFloat() - 0.5f) * 0.25f, 0.35f + rnd.nextFloat() * 0.5f,
                        rnd.nextFloat() * 360, colors[i % colors.length]});
            }
            startAt = System.currentTimeMillis();
            setVisibility(VISIBLE);
            ValueAnimator a = ValueAnimator.ofFloat(0, 1);
            a.setDuration(2600);
            a.addUpdateListener(v -> invalidate());
            a.addListener(new android.animation.AnimatorListenerAdapter() {
                @Override public void onAnimationEnd(android.animation.Animator an) { setVisibility(GONE); }
            });
            a.start();
        }
        @Override protected void onDraw(Canvas c) {
            float t = (System.currentTimeMillis() - startAt) / 1000f;
            int w = getWidth(), h = getHeight();
            for (float[] q : parts) {
                float x = (q[0] + q[2] * t) * w;
                float y = (q[1] + q[3] * t + 0.22f * t * t) * h;
                if (y > h + 30) continue;
                c.save(); c.translate(x, y); c.rotate(q[4] + t * 320);
                p.setColor((int) q[5]);
                c.drawRoundRect(new RectF(-dp(5), -dp(3), dp(5), dp(3)), dp(2), dp(2), p);
                c.restore();
            }
        }
    }

    final class ChartView extends View {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        List<String> labels = new ArrayList<>(); List<Long> values = new ArrayList<>();
        float anim;
        ChartView() { super(MainActivity.this); }
        void setData(List<String> l, List<Long> v) {
            labels = l; values = v;
            ValueAnimator a = ValueAnimator.ofFloat(0, 1);
            a.setDuration(700); a.setInterpolator(new DecelerateInterpolator());
            a.addUpdateListener(x -> { anim = (float) x.getAnimatedValue(); invalidate(); });
            a.start();
            setVisibility(l.isEmpty() ? GONE : VISIBLE);
        }
        @Override protected void onMeasure(int w, int h) {
            setMeasuredDimension(MeasureSpec.getSize(w), dp(Math.max(10, labels.size() * 34 + 12)));
        }
        @Override protected void onDraw(Canvas c) {
            if (labels.isEmpty()) return;
            long max = 1; for (long v : values) max = Math.max(max, v);
            int[] colors = {0xFF5B4BD6, 0xFF2EC4B6, 0xFFFFD166, 0xFFFF6B9D, 0xFF4CC9F0, 0xFF9D8FFF};
            float labelW = dp(92), barMax = getWidth() - labelW - dp(76);
            for (int i = 0; i < labels.size(); i++) {
                float y = dp(8 + i * 34);
                p.setColor(fg); p.setTextSize(dp(12)); p.setTypeface(Typeface.DEFAULT_BOLD);
                String lab = labels.get(i);
                if (lab.length() > 9) lab = lab.substring(0, 9) + "…";
                c.drawText(lab, 0, y + dp(15), p);
                float bw = Math.max(dp(6), barMax * values.get(i) / (float) max * anim);
                p.setShader(new LinearGradient(labelW, 0, labelW + bw, 0,
                        colors[i % colors.length], Color.argb(160, 255, 255, 255), Shader.TileMode.CLAMP));
                c.drawRoundRect(new RectF(labelW, y, labelW + bw, y + dp(20)), dp(10), dp(10), p);
                p.setShader(null); p.setColor(sub); p.setTypeface(Typeface.DEFAULT);
                c.drawText(fmtSize(values.get(i)), labelW + bw + dp(6), y + dp(15), p);
            }
        }
    }

    void buildUi() {
        // 이전 화면 히어로 애니메이터 정리 (테마 바꿀 때마다 쌓여 CPU를 먹었다)
        for (ValueAnimator a : animators) a.cancel();
        animators.clear();
        // 화면을 다시 그려도 입력 중이던 비밀번호·검색어·선택 유지
        final String keepPw = passwordBox == null ? null : passwordBox.getText().toString();
        final boolean keepUsePw = usePassword != null && usePassword.isChecked();
        final String keepOpenPw = openPasswordBox == null ? null : openPasswordBox.getText().toString();
        final String keepSearch = searchBox == null ? null : searchBox.getText().toString();
        final int keepLevel = levelSpinner == null ? -1 : levelSpinner.getSelectedItemPosition();
        final int keepFormat = formatSpinner == null ? -1 : formatSpinner.getSelectedItemPosition();
        final int keepSort = sortSpinner == null ? -1 : sortSpinner.getSelectedItemPosition();
        bgTop = dark ? Color.parseColor("#14141E") : Color.parseColor("#E9E6FF");
        bgBottom = dark ? Color.parseColor("#0B2B30") : Color.parseColor("#D8F3F0");
        card = dark ? Color.parseColor("#1E1E28") : Color.WHITE;
        fg = dark ? Color.parseColor("#F4F3FF") : Color.parseColor("#1B1A26");
        sub = dark ? Color.parseColor("#A7A5C0") : Color.parseColor("#66637A");
        int[] theme = THEMES[Math.max(0, Math.min(prefs.getInt("theme", 0), THEMES.length - 1))];
        accent = theme[0]; accent2 = theme[1];
        if (contrast) { fg = dark ? Color.WHITE : Color.BLACK;
            sub = dark ? Color.parseColor("#E8E8FF") : Color.parseColor("#222233"); }

        frame = new FrameLayout(this);
        ScrollView scroll = new ScrollView(this);
        scroll.setBackground(grad(bgTop, bgBottom, 0));
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(0, 0, 0, dp(32));
        scroll.addView(root);
        frame.addView(scroll);

        // 히어로
        FrameLayout heroBox = new FrameLayout(this);
        HeroView hero = new HeroView();
        heroBox.addView(hero, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(215)));
        LinearLayout heroText = new LinearLayout(this);
        heroText.setOrientation(LinearLayout.VERTICAL);
        heroText.setPadding(dp(20), dp(18), dp(20), dp(18));
        TextView title = tv("집모아 ZIP", 32, Color.WHITE, true);
        title.setShadowLayer(dp(6), 0, dp(2), Color.argb(160, 0, 0, 40));
        heroText.addView(title);
        TextView desc = tv(t("모으고 · 잠그고 · 풀고 · 나눠요", "Collect · Lock · Extract · Share"), 16, Color.parseColor("#EDE9FF"), true);
        desc.setShadowLayer(dp(4), 0, dp(1), Color.argb(160, 0, 0, 40));
        heroText.addView(desc);
        Button darkBtn = new Button(this);
        darkBtn.setText(dark ? "☀️ 밝게" : "🌙 어둡게");
        darkBtn.setAllCaps(false); darkBtn.setTextColor(Color.WHITE);
        darkBtn.setBackground(grad(Color.argb(120, 255, 255, 255), Color.argb(70, 255, 255, 255), 20));
        LinearLayout.LayoutParams dlp = new LinearLayout.LayoutParams(dp(118), dp(42));
        dlp.setMargins(0, dp(10), 0, 0);
        darkBtn.setLayoutParams(dlp);
        darkBtn.setOnClickListener(v -> {
            dark = !dark; prefs.edit().putBoolean("dark", dark).apply();
            buildUi(); refreshLists();
        });
        heroText.addView(darkBtn);
        heroBox.addView(heroText);
        root.addView(heroBox);

        // 진행률
        LinearLayout progBox = new LinearLayout(this);
        progBox.setOrientation(LinearLayout.HORIZONTAL);
        progBox.setGravity(Gravity.CENTER_VERTICAL);
        progBox.setPadding(dp(18), dp(10), dp(18), 0);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100); progress.setProgress(0);
        progress.setVisibility(View.GONE);
        progBox.addView(progress, new LinearLayout.LayoutParams(0, dp(14), 1));
        percentView = tv("", 15, accent, true);
        percentView.setPadding(dp(10), 0, 0, 0);
        progBox.addView(percentView);
        root.addView(progBox);

        statusView = tv("준비됐어요. 파일을 골라 보세요!", 15, dark ? Color.parseColor("#B9B0FF") : accent, true);
        statusView.setPadding(dp(18), dp(6), dp(18), dp(2));
        root.addView(statusView);

        // ===== 만들기 =====
        LinearLayout make = section("📦", t("ZIP 만들기", "Create archive"));
        LinearLayout row1 = new LinearLayout(this);
        row1.setOrientation(LinearLayout.HORIZONTAL);
        Button pickBtn = btn("📄 파일 고르기", accent, Color.parseColor("#7C6CF0"), v -> pickFiles());
        pickBtn.setLayoutParams(new LinearLayout.LayoutParams(0, dp(56), 1));
        Button folderBtn = btn("📁 폴더 통째로", accent2, Color.parseColor("#2EC4B6"), v -> {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            startActivityForResult(i, REQ_PICK_FOLDER);
        });
        LinearLayout.LayoutParams flp = new LinearLayout.LayoutParams(0, dp(56), 1);
        flp.setMargins(dp(10), dp(6), 0, dp(6));
        folderBtn.setLayoutParams(flp);
        row1.addView(pickBtn); row1.addView(folderBtn);
        make.addView(row1);
        pickedInfo = tv("고른 파일 없음", 15, sub, true);
        make.addView(pickedInfo);
        pickedList = new ListView(this);
        pickedList.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(168)));
        pickedList.setDivider(null);
        pickedList.setOnItemClickListener((p, v, pos, id) -> {
            v.animate().scaleX(0.94f).alpha(0.4f).setDuration(140).withEndAction(() -> {
                new AlertDialog.Builder(this).setTitle(picked.get(pos).name)
                        .setMessage("이 파일을 목록에서 뺄까요?")
                        .setPositiveButton("빼기", (d, w) -> { picked.remove(pos); refreshLists(); })
                        .setNegativeButton("취소", (d, w) -> refreshLists()).show();
            }).start();
        });
        make.addView(pickedList);
        make.addView(btn("🧹 목록 비우기", Color.parseColor("#8A87A3"), Color.parseColor("#6E6B8A"),
                v -> { picked.clear(); refreshLists(); status("목록을 비웠어요"); }));
        make.addView(tv("압축 정도", 15, fg, true));
        levelSpinner = new Spinner(this);
        levelSpinner.setAdapter(new ArrayAdapter<>(this,
                android.R.layout.simple_spinner_dropdown_item,
                new String[]{"⚡ 빠르게 (낮은 압축)", "⚖️ 보통", "🗜️ 최대 압축 (느림)", "📦 압축 없이 묶기만"}));
        levelSpinner.setSelection(keepLevel >= 0 ? keepLevel
                : Math.max(0, Math.min(3, prefs.getInt("level", 1))));
        make.addView(levelSpinner);
        make.addView(tv(t("형식", "Format"), 15, fg, true));
        formatSpinner = new Spinner(this);
        formatSpinner.setAdapter(new ArrayAdapter<>(this,
                android.R.layout.simple_spinner_dropdown_item,
                new String[]{"ZIP", "TAR", "TAR.GZ", "GZ (파일 1개)"}));
        formatSpinner.setSelection(keepFormat >= 0 ? keepFormat
                : Math.max(0, Math.min(3, prefs.getInt("format", 0))));
        formatSpinner.setContentDescription(t("압축 형식 선택", "Choose archive format"));
        make.addView(formatSpinner);
        LinearLayout rowTools = new LinearLayout(this);
        rowTools.setOrientation(LinearLayout.HORIZONTAL);
        Button predictBtn = btn(t("📏 용량 예측", "📏 Estimate size"),
                Color.parseColor("#3D8BFF"), Color.parseColor("#5B4BD6"), v -> predictSize());
        predictBtn.setLayoutParams(new LinearLayout.LayoutParams(0, dp(56), 1));
        Button dupBtn = btn(t("👯 중복 찾기", "👯 Find duplicates"),
                accent2, Color.parseColor("#2EC4B6"), v -> findDuplicatesPicked());
        LinearLayout.LayoutParams dlp2 = new LinearLayout.LayoutParams(0, dp(56), 1);
        dlp2.setMargins(dp(10), dp(6), 0, dp(6));
        dupBtn.setLayoutParams(dlp2);
        rowTools.addView(predictBtn); rowTools.addView(dupBtn);
        make.addView(rowTools);
        usePassword = new CheckBox(this);
        usePassword.setText("🔒 비밀번호 걸기 (표준 ZIP 암호화)");
        usePassword.setTextColor(fg); usePassword.setTextSize(15);
        make.addView(usePassword);
        passwordBox = input("비밀번호 입력", true);
        passwordBox.setVisibility(View.GONE);
        make.addView(passwordBox);
        usePassword.setOnCheckedChangeListener((b, checked) -> {
            passwordBox.setVisibility(checked ? View.VISIBLE : View.GONE);
            if (checked) { passwordBox.setAlpha(0); passwordBox.animate().alpha(1).setDuration(300).start(); }
        });
        make.addView(btn("💾 ZIP으로 저장하기", Color.parseColor("#FF8A3D"), Color.parseColor("#FF5E7A"),
                v -> createZip()));
        make.addView(btn("📤 만든 ZIP 공유하기", Color.parseColor("#3D8BFF"), Color.parseColor("#5B4BD6"),
                v -> shareLastZip()));

        // ===== 풀기 =====
        LinearLayout open = section("🎁", t("압축 풀기", "Extract archive"));
        LinearLayout row2 = new LinearLayout(this);
        row2.setOrientation(LinearLayout.HORIZONTAL);
        Button zipBtn = btn("🗂️ ZIP 고르기", accent, Color.parseColor("#7C6CF0"), v -> pickZip());
        zipBtn.setLayoutParams(new LinearLayout.LayoutParams(0, dp(56), 1));
        Button batchBtn = btn("📚 여러 ZIP 한꺼번에", accent2, Color.parseColor("#2EC4B6"), v -> {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/zip", "application/octet-stream"});
            startActivityForResult(i, REQ_PICK_MULTI_ZIP);
        });
        LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(0, dp(56), 1);
        blp.setMargins(dp(10), dp(6), 0, dp(6));
        batchBtn.setLayoutParams(blp);
        row2.addView(zipBtn); row2.addView(batchBtn);
        open.addView(row2);
        zipInfo = tv("고른 ZIP 없음", 15, sub, true);
        open.addView(zipInfo);
        openPasswordBox = input("🔑 비밀번호 ZIP이면 여기에 입력", true);
        open.addView(openPasswordBox);
        searchBox = input("🔍 ZIP 안에서 찾기", false);
        searchBox.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) { refreshEntries(); }
            public void afterTextChanged(Editable s) {}
        });
        open.addView(searchBox);
        open.addView(tv("정렬", 15, fg, true));
        sortSpinner = new Spinner(this);
        sortSpinner.setAdapter(new ArrayAdapter<>(this,
                android.R.layout.simple_spinner_dropdown_item,
                new String[]{"이름순", "큰 파일순", "작은 파일순"}));
        sortSpinner.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            public void onItemSelected(android.widget.AdapterView<?> p, View v, int pos, long id) { refreshEntries(); }
            public void onNothingSelected(android.widget.AdapterView<?> p) {}
        });
        open.addView(sortSpinner);
        entryList = new ListView(this);
        entryList.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(250)));
        entryList.setDivider(null);
        entryList.setOnItemClickListener((p, v, pos, id) -> entryMenu(shownEntries.get(pos)));
        open.addView(entryList);
        open.addView(tv("항목을 누르면 미리보기 · 꺼내기 · 열기 · 공유를 골라요.", 12, sub, false));
        statsView = tv("", 13, sub, false);
        open.addView(statsView);
        chart = new ChartView();
        chart.setVisibility(View.GONE);
        open.addView(chart);
        open.addView(btn("🎉 전부 풀기 (폴더 고르기)", Color.parseColor("#FF8A3D"), Color.parseColor("#FF5E7A"),
                v -> {
                    if (zipTemp == null) { toast("먼저 ZIP 파일을 골라 주세요"); return; }
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                    startActivityForResult(i, REQ_PICK_TREE);
                }));

        // ===== 기록 =====
        LinearLayout hist = section("🕘", t("최근 작업", "Recent activity"));
        historyList = new ListView(this);
        historyList.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(170)));
        historyList.setDivider(null);
        hist.addView(historyList);
        hist.addView(btn("🧹 기록 지우기", Color.parseColor("#8A87A3"), Color.parseColor("#6E6B8A"),
                v -> { prefs.edit().remove("history").apply(); refreshLists(); }));

        // ===== 도구 상자 =====
        LinearLayout tools = section("🧰", t("도구 상자", "Toolbox"));
        tools.addView(btn(t("✂️ 파일 분할하기 (.001, .002…)", "✂️ Split file"),
                accent, Color.parseColor("#7C6CF0"), v -> pickOne(REQ_SPLIT_FILE)));
        tools.addView(btn(t("🧩 분할 파일 병합하기", "🧩 Merge split parts"),
                accent2, Color.parseColor("#2EC4B6"), v -> pickMany(REQ_MERGE_PARTS)));
        tools.addView(btn(t("🔐 파일 해시 (SHA-256 · MD5)", "🔐 File hash (SHA-256 · MD5)"),
                Color.parseColor("#FF8A3D"), Color.parseColor("#FF5E7A"), v -> pickOne(REQ_HASH_FILE)));
        tools.addView(btn(t("👯 열린 압축파일 속 중복 찾기", "👯 Duplicates in open archive"),
                Color.parseColor("#3D8BFF"), Color.parseColor("#5B4BD6"), v -> findDuplicatesArchive()));
        tools.addView(tv(t("RAR·7z는 전용 라이브러리가 필요해 아직 열 수 없어요. TAR·TAR.GZ·GZ·ZIP은 만들고 풀 수 있어요.",
                "RAR/7z need a dedicated library and cannot be opened yet. TAR, TAR.GZ, GZ and ZIP are supported."),
                12, sub, false));

        // ===== 즐겨찾기 · 최근 파일 =====
        LinearLayout fav = section("⭐", t("즐겨찾기 폴더 · 최근 파일", "Favorite folders · Recent files"));
        fav.addView(btn(t("⭐ 즐겨찾기 폴더 추가", "⭐ Add favorite folder"),
                accent, Color.parseColor("#7C6CF0"), v -> {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                    i.addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                            | Intent.FLAG_GRANT_READ_URI_PERMISSION
                            | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                    startActivityForResult(i, REQ_FAV_FOLDER);
                }));
        favList = new ListView(this);
        favList.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(132)));
        favList.setDivider(null);
        favList.setOnItemClickListener((pp, v, pos, id) -> favMenu(pos));
        fav.addView(favList);
        fav.addView(tv(t("최근 연 압축파일 (눌러서 다시 열기)", "Recent archives (tap to reopen)"), 15, fg, true));
        recentList = new ListView(this);
        recentList.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(132)));
        recentList.setDivider(null);
        recentList.setOnItemClickListener((pp, v, pos, id) -> {
            String[] items = storedList("recents");
            if (pos < items.length) {
                String[] parts = items[pos].split("\u0001");
                if (parts.length >= 2) openZip(Uri.parse(parts[1]));
            }
        });
        fav.addView(recentList);

        // ===== 자동 백업 =====
        LinearLayout backup = section("⏰", t("예약 자동 백업", "Scheduled backup"));
        backup.addView(tv(backupInfo(), 13, sub, false));
        backupSpinner = new Spinner(this);
        backupSpinner.setAdapter(new ArrayAdapter<>(this,
                android.R.layout.simple_spinner_dropdown_item,
                new String[]{t("끔", "Off"), t("매일", "Daily"), t("매주", "Weekly")}));
        long curInterval = prefs.getLong("backup_interval", 0);
        final int initialBackupSel = curInterval == 0 ? 0
                : curInterval <= 24L * 3600 * 1000 ? 1 : 2;
        backupSpinner.setSelection(initialBackupSel);
        backupSpinner.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            boolean first = true;
            public void onItemSelected(android.widget.AdapterView<?> pp, View v, int pos, long id) {
                // 처음 표시될 때 자동 호출되는 선택으로 예약을 밀지 않는다
                if (first) { first = false; if (pos == initialBackupSel) return; }
                applyBackupInterval();
            }
            public void onNothingSelected(android.widget.AdapterView<?> pp) {}
        });
        backup.addView(backupSpinner);
        backup.addView(btn(t("💾 백업 저장 폴더 고르기", "💾 Choose backup folder"),
                accent2, Color.parseColor("#2EC4B6"), v -> {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                    i.addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                            | Intent.FLAG_GRANT_READ_URI_PERMISSION
                            | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                    startActivityForResult(i, REQ_BACKUP_DST);
                }));
        backup.addView(btn(t("▶️ 지금 바로 백업하기", "▶️ Back up now"),
                Color.parseColor("#FF8A3D"), Color.parseColor("#FF5E7A"), v -> backupNow()));
        backup.addView(tv(t("백업 원본은 즐겨찾기 폴더 메뉴에서 지정해요. 기기 사정에 따라 예약 시각은 조금 늦어질 수 있어요.",
                "Set the backup source from a favorite folder menu. Timing may slip a little."),
                12, sub, false));

        // ===== 설정 =====
        LinearLayout settings = section("⚙️", t("설정 · 접근성", "Settings · Accessibility"));
        settings.addView(btn(english ? "🌐 한국어로 보기" : "🌐 View in English",
                accent, Color.parseColor("#7C6CF0"), v -> {
                    english = !english;
                    prefs.edit().putBoolean("english", english).apply();
                    buildUi(); refreshLists();
                }));
        settings.addView(tv(t("테마 색상", "Theme color"), 15, fg, true));
        LinearLayout themeRow = new LinearLayout(this);
        themeRow.setOrientation(LinearLayout.HORIZONTAL);
        String[] themeNames = {"보라", "청록", "주황", "파랑", "분홍"};
        for (int i = 0; i < THEMES.length; i++) {
            final int idx = i;
            Button tb = new Button(this);
            tb.setText(themeNames[i]); tb.setAllCaps(false);
            tb.setTextColor(Color.WHITE); tb.setTypeface(Typeface.DEFAULT_BOLD);
            tb.setBackground(grad(THEMES[i][0], THEMES[i][1], 14));
            tb.setContentDescription(t("테마 색상 ", "Theme color ") + themeNames[i]);
            LinearLayout.LayoutParams tlp = new LinearLayout.LayoutParams(0, dp(48), 1);
            tlp.setMargins(dp(3), dp(6), dp(3), dp(6));
            tb.setLayoutParams(tlp);
            tb.setOnClickListener(v -> {
                prefs.edit().putInt("theme", idx).apply();
                buildUi(); refreshLists();
            });
            themeRow.addView(tb);
        }
        settings.addView(themeRow);
        settings.addView(btn(t("🔠 큰 글자 ", "🔠 Large text ")
                        + (fontScale > 1f ? t("끄기", "off") : t("켜기", "on")),
                accent2, Color.parseColor("#2EC4B6"), v -> {
                    fontScale = fontScale > 1f ? 1f : 1.3f;
                    prefs.edit().putFloat("fontScale", fontScale).apply();
                    buildUi(); refreshLists();
                }));
        settings.addView(btn(t("◐ 고대비 ", "◐ High contrast ")
                        + (contrast ? t("끄기", "off") : t("켜기", "on")),
                Color.parseColor("#3D8BFF"), Color.parseColor("#5B4BD6"), v -> {
                    contrast = !contrast;
                    prefs.edit().putBoolean("contrast", contrast).apply();
                    buildUi(); refreshLists();
                }));
        settings.addView(tv(t("홈 화면 위젯: 홈 화면 길게 누르기 → 위젯 → 집모아 ZIP",
                "Home widget: long-press home screen → Widgets → Zipmoa"),
                12, sub, false));

        TextView foot = tv("집모아 ZIP 1.2.1 · ZIP/TAR/GZ · 분할/병합 · 해시 · 자동 백업", 12, sub, false);
        foot.setGravity(Gravity.CENTER);
        foot.setPadding(dp(18), dp(10), dp(18), 0);
        root.addView(foot);

        confetti = new ConfettiView();
        frame.addView(confetti, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(frame);
        if (keepPw != null) passwordBox.setText(keepPw);
        if (keepUsePw) usePassword.setChecked(true);
        if (keepOpenPw != null) openPasswordBox.setText(keepOpenPw);
        if (keepSort >= 0) sortSpinner.setSelection(keepSort);
        if (keepSearch != null) searchBox.setText(keepSearch);
        refreshLists();
    }

    void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }
    void status(String s) { runOnUiThread(() -> statusView.setText(s)); }

    void busy(boolean on) {
        runOnUiThread(() -> {
            progress.setVisibility(on ? View.VISIBLE : View.GONE);
            if (!on) percentView.setText("");
            if (on) setPercent(0);
        });
    }

    void setPercent(int pct) {
        runOnUiThread(() -> {
            ObjectAnimator a = ObjectAnimator.ofInt(progress, "progress", progress.getProgress(), pct);
            a.setDuration(280); a.start();
            percentView.setText(pct + "%");
        });
    }

    void celebrate() { runOnUiThread(() -> confetti.burst()); }

    static String fmtSize(long n) {
        if (n < 0) return "?";
        if (n < 1024) return n + " B";
        if (n < 1024 * 1024) return String.format(Locale.KOREA, "%.1f KB", n / 1024.0);
        if (n < 1024L * 1024 * 1024) return String.format(Locale.KOREA, "%.1f MB", n / 1048576.0);
        return String.format(Locale.KOREA, "%.2f GB", n / 1073741824.0);
    }

    static String iconFor(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.endsWith("/")) return "📁";
        if (n.matches(".*\\.(png|jpg|jpeg|gif|webp|bmp)$")) return "🖼️";
        if (n.matches(".*\\.(mp4|mov|mkv|avi|webm)$")) return "🎬";
        if (n.matches(".*\\.(mp3|wav|m4a|ogg|flac)$")) return "🎵";
        if (n.matches(".*\\.(zip|rar|7z|tar|gz)$")) return "📦";
        if (n.matches(".*\\.(pdf)$")) return "📕";
        if (n.matches(".*\\.(doc|docx|hwp|hwpx)$")) return "📘";
        if (n.matches(".*\\.(xls|xlsx|csv)$")) return "📗";
        if (n.matches(".*\\.(ppt|pptx)$")) return "📙";
        if (n.matches(".*\\.(txt|md|log|json|xml)$")) return "📄";
        if (n.matches(".*\\.(apk)$")) return "🤖";
        return "📄";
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

    // 행 어댑터 (큰 아이콘 + 등장 모션 + 크기 바)
    BaseAdapter rowAdapter(List<String[]> rows) {
        return new BaseAdapter() {
            public int getCount() { return rows.size(); }
            public Object getItem(int i) { return rows.get(i); }
            public long getItemId(int i) { return i; }
            public View getView(int pos, View convert, ViewGroup parent) {
                LinearLayout row = new LinearLayout(MainActivity.this);
                row.setOrientation(LinearLayout.HORIZONTAL);
                row.setGravity(Gravity.CENTER_VERTICAL);
                row.setBackground(grad(dark ? Color.parseColor("#2B2B3B") : Color.parseColor("#F4F2FF"),
                        dark ? Color.parseColor("#23232F") : Color.WHITE, 14));
                row.setPadding(dp(12), dp(9), dp(12), dp(9));
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                lp.setMargins(0, dp(3), 0, dp(3));
                row.setLayoutParams(lp);
                TextView icon = tv(rows.get(pos)[0], 24, fg, false);
                row.addView(icon);
                LinearLayout col = new LinearLayout(MainActivity.this);
                col.setOrientation(LinearLayout.VERTICAL);
                col.setPadding(dp(10), 0, 0, 0);
                TextView name = tv(rows.get(pos)[1], 15, fg, true);
                name.setSingleLine(true);
                name.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE);
                col.addView(name);
                col.addView(tv(rows.get(pos)[2], 12, sub, false));
                row.addView(col, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
                row.setAlpha(0f); row.setTranslationX(dp(28));
                row.animate().alpha(1f).translationX(0).setDuration(340)
                        .setStartDelay(Math.min(pos, 10) * 35L)
                        .setInterpolator(new DecelerateInterpolator()).start();
                return row;
            }
        };
    }

    void refreshLists() {
        if (pickedList == null) return;
        List<String[]> rows = new ArrayList<>();
        long total = 0;
        for (Picked p : new ArrayList<>(picked)) {
            rows.add(new String[]{iconFor(p.name), p.entryName, fmtSize(p.size)});
            if (p.size > 0) total += p.size;
        }
        pickedList.setAdapter(rowAdapter(rows));
        pickedInfo.setText(picked.isEmpty() ? "고른 파일 없음"
                : "✅ " + picked.size() + "개 · 합계 " + fmtSize(total));
        refreshEntries();
        String h = prefs.getString("history", "");
        List<String[]> hrows = new ArrayList<>();
        if (!h.isEmpty()) for (String line : h.split("\n"))
            if (!line.isEmpty()) hrows.add(new String[]{"🕘", line, ""});
        historyList.setAdapter(rowAdapter(hrows));
        if (favList != null) {
            List<String[]> frows = new ArrayList<>();
            for (String item : storedList("favorites"))
                frows.add(new String[]{"⭐", item.split("\u0001")[0], t("눌러서 메뉴 열기", "Tap for menu")});
            favList.setAdapter(rowAdapter(frows));
        }
        if (recentList != null) {
            List<String[]> rrows = new ArrayList<>();
            for (String item : storedList("recents"))
                rrows.add(new String[]{"📦", item.split("\u0001")[0], t("눌러서 다시 열기", "Tap to reopen")});
            recentList.setAdapter(rowAdapter(rrows));
        }
    }

    String[] storedList(String key) {
        String v = prefs.getString(key, "");
        if (v.isEmpty()) return new String[0];
        return v.split("\n");
    }

    void addStored(String key, String name, Uri uri, int max) {
        name = name.replace("\n", " ").replace("\u0001", " ");
        StringBuilder sb = new StringBuilder(name + "\u0001" + uri);
        int n = 1;
        for (String item : storedList(key)) {
            if (n >= max) break;
            if (item.endsWith("\u0001" + uri)) continue;
            sb.append("\n").append(item); n++;
        }
        prefs.edit().putString(key, sb.toString()).apply();
    }

    void favMenu(int pos) {
        String[] items = storedList("favorites");
        if (pos >= items.length) return;
        String[] parts = items[pos].split("\u0001");
        if (parts.length < 2) return;
        Uri uri = Uri.parse(parts[1]);
        new AlertDialog.Builder(this).setTitle("⭐ " + parts[0])
                .setItems(new String[]{t("📁 파일 전부 담기", "Add all files"),
                        t("⏰ 자동 백업 원본으로 지정", "Set as backup source"),
                        t("🗑️ 즐겨찾기에서 지우기", "Remove favorite")}, (d, which) -> {
                    if (which == 0) addFolder(uri);
                    else if (which == 1) {
                        prefs.edit().putString("backup_src", parts[1])
                                .putString("backup_src_name", parts[0]).apply();
                        toast(t("백업 원본으로 지정했어요", "Backup source set"));
                        buildUi(); refreshLists();
                    } else {
                        StringBuilder sb = new StringBuilder();
                        for (int i = 0; i < items.length; i++)
                            if (i != pos) { if (sb.length() > 0) sb.append("\n"); sb.append(items[i]); }
                        prefs.edit().putString("favorites", sb.toString()).apply();
                        refreshLists();
                    }
                }).show();
    }

    String backupInfo() {
        String src = prefs.getString("backup_src_name", t("지정 안 됨", "not set"));
        String dst = prefs.getString("backup_dst_name", t("지정 안 됨", "not set"));
        long last = prefs.getLong("backup_last", 0);
        String lastS = last == 0 ? t("없음", "none")
                : new SimpleDateFormat("MM-dd HH:mm", Locale.KOREA).format(new Date(last));
        long next = prefs.getLong("backup_next", 0);
        String nextS = prefs.getLong("backup_interval", 0) <= 0 || next <= 0
                ? t("없음", "none")
                : new SimpleDateFormat("MM-dd HH:mm", Locale.KOREA).format(new Date(next));
        String err = prefs.getString("backup_last_error", "");
        return t("원본: ", "Source: ") + src + "\n" + t("저장 폴더: ", "Folder: ") + dst
                + "\n" + t("마지막 백업: ", "Last backup: ") + lastS
                + "\n" + t("다음 예약: ", "Next: ") + nextS
                + (err.isEmpty() ? "" : "\n⚠️ " + t("마지막 예약 백업 실패: ", "Last scheduled backup failed: ") + err);
    }

    void applyBackupInterval() {
        int sel = backupSpinner == null ? 0 : backupSpinner.getSelectedItemPosition();
        long interval = sel == 1 ? 24L * 3600 * 1000 : sel == 2 ? 7L * 24 * 3600 * 1000 : 0;
        boolean changed = prefs.getLong("backup_interval", 0) != interval;
        prefs.edit().putLong("backup_interval", interval).apply();
        BackupReceiver.schedule(this, changed);
    }

    void backupNow() {
        BackupReceiver.schedule(this); // 기존 예약 시각 유지
        busy(true); status(t("백업 중…", "Backing up…"));
        new Thread(() -> {
            try {
                String r = BackupReceiver.runBackup(this);
                status("🎉 " + t("백업 완료: ", "Backup done: ") + r);
                addHistory("자동 백업 · " + r);
                celebrate();
                runOnUiThread(() -> { buildUi(); refreshLists(); });
            } catch (Exception e) {
                status(t("백업 실패: ", "Backup failed: ") + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void pickOne(int req) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivityForResult(i, req);
    }

    void pickMany(int req) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        startActivityForResult(i, req);
    }

    static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }

    String hashOf(Uri uri, String algo) throws Exception {
        MessageDigest md = MessageDigest.getInstance(algo);
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) throw new Exception("파일을 열 수 없어요");
            byte[] buf = new byte[65536]; int r;
            while ((r = in.read(buf)) != -1) md.update(buf, 0, r);
        }
        return hex(md.digest());
    }

    /** SHA-256·MD5를 한 번만 읽어 동시에 계산 (파일이 중간에 바뀌어도 한 쌍으로 맞음) */
    String[] hashBoth(Uri uri) throws Exception {
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        MessageDigest md5 = MessageDigest.getInstance("MD5");
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) throw new Exception("파일을 열 수 없어요");
            byte[] buf = new byte[65536]; int r;
            while ((r = in.read(buf)) != -1) { sha.update(buf, 0, r); md5.update(buf, 0, r); }
        }
        return new String[]{hex(sha.digest()), hex(md5.digest())};
    }

    void showHash(Uri uri) {
        busy(true); status(t("해시 계산 중…", "Hashing…"));
        new Thread(() -> {
            try {
                String[] both = hashBoth(uri);
                String sha = both[0];
                String md5 = both[1];
                String[] ns = nameSize(uri);
                String text = ns[0] + "\n" + fmtSize(Long.parseLong(ns[1]))
                        + "\n\nSHA-256\n" + sha + "\n\nMD5\n" + md5;
                runOnUiThread(() -> new AlertDialog.Builder(this)
                        .setTitle("🔐 " + t("파일 해시", "File hash"))
                        .setMessage(text)
                        .setPositiveButton(t("SHA-256 복사", "Copy SHA-256"), (d, w) -> {
                            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                            cm.setPrimaryClip(ClipData.newPlainText("sha256", sha));
                            toast(t("복사했어요", "Copied"));
                        })
                        .setNegativeButton(t("닫기", "Close"), null).show());
                status(t("해시 계산 완료", "Hash done"));
            } catch (Exception e) {
                status(t("해시 실패: ", "Hash failed: ") + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void predictSize() {
        if (picked.isEmpty()) { toast(t("먼저 파일을 골라 주세요", "Pick files first")); return; }
        busy(true); status(t("용량 예측 중…", "Estimating…"));
        final int level = levelValue();
        final List<Picked> snapshot = new ArrayList<>(picked);
        new Thread(() -> {
            try {
                long total = 0, sampleIn = 0, sampleOut = 0;
                for (Picked pk : snapshot) {
                    if (pk.size > 0) total += pk.size;
                    byte[] data;
                    try (InputStream in = getContentResolver().openInputStream(pk.uri)) {
                        ByteArrayOutputStream bos = new ByteArrayOutputStream();
                        byte[] buf = new byte[65536]; int r;
                        while (bos.size() < 262144 && (r = in.read(buf)) > 0)
                            bos.write(buf, 0, Math.min(r, 262144 - bos.size()));
                        data = bos.toByteArray();
                    }
                    if (pk.size < 0) total += data.length; // 크기 모르면 표본만큼만 (최소치)
                    if (data.length == 0) continue;
                    if (level == Deflater.NO_COMPRESSION) {
                        sampleIn += data.length; sampleOut += data.length; continue;
                    }
                    java.util.zip.Deflater d = new java.util.zip.Deflater(level, true);
                    d.setInput(data); d.finish();
                    byte[] out = new byte[data.length + 1024];
                    int n = 0;
                    while (!d.finished()) {
                        int m = d.deflate(out);
                        if (m == 0 && !d.finished()) break;
                        n += m;
                    }
                    d.end();
                    sampleIn += data.length; sampleOut += n;
                }
                double ratio = sampleIn > 0 ? (double) sampleOut / sampleIn : 1;
                long est = (long) (total * ratio) + snapshot.size() * 200L;
                String msg = t("원래 합계 ", "Original ") + fmtSize(total)
                        + "\n" + t("예상 압축 크기 약 ", "Estimated archive size ~") + fmtSize(est)
                        + " (" + Math.round(ratio * 100) + "%)"
                        + "\n" + t("파일 앞부분 표본으로 계산한 추정치예요.",
                        "Estimated from file samples.");
                runOnUiThread(() -> new AlertDialog.Builder(this)
                        .setTitle("📏 " + t("용량 예측", "Size estimate"))
                        .setMessage(msg).setPositiveButton(t("확인", "OK"), null).show());
                status(t("예측 완료: 약 ", "Estimate: ~") + fmtSize(est));
            } catch (Exception e) {
                status(t("예측 실패: ", "Estimate failed: ") + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void findDuplicatesPicked() {
        if (picked.size() < 2) { toast(t("파일을 2개 이상 담아 주세요", "Add at least 2 files")); return; }
        busy(true); status(t("중복 찾는 중…", "Finding duplicates…"));
        new Thread(() -> {
            try {
                List<Picked> snapshot = new ArrayList<>(picked);
                Map<Long, Integer> sizeCount = new HashMap<>();
                for (Picked pk : snapshot)
                    sizeCount.put(pk.size, sizeCount.getOrDefault(pk.size, 0) + 1);
                Map<String, List<String>> byHash = new HashMap<>();
                for (Picked pk : snapshot) {
                    if (pk.size >= 0 && sizeCount.get(pk.size) < 2) continue; // 크기 다르면 중복 아님
                    String key = pk.size + ":" + hashOf(pk.uri, "SHA-256");
                    List<String> l = byHash.get(key);
                    if (l == null) { l = new ArrayList<>(); byHash.put(key, l); }
                    l.add(pk.entryName + " (" + fmtSize(pk.size) + ")");
                }
                StringBuilder sb = new StringBuilder();
                int groups = 0;
                for (List<String> l : byHash.values()) if (l.size() > 1) {
                    groups++;
                    sb.append("👯 ").append(String.join("\n   = ", l)).append("\n\n");
                }
                String msg = groups == 0 ? t("중복 파일이 없어요 🎉", "No duplicates 🎉")
                        : t("중복 ", "Duplicate groups: ") + groups + t("묶음\n\n", "\n\n") + sb;
                runOnUiThread(() -> new AlertDialog.Builder(this)
                        .setTitle("👯 " + t("중복 파일", "Duplicates"))
                        .setMessage(msg).setPositiveButton(t("확인", "OK"), null).show());
                status(groups == 0 ? t("중복 없음", "No duplicates")
                        : t("중복 ", "Duplicates: ") + groups + t("묶음", " groups"));
            } catch (Exception e) {
                status(t("중복 찾기 실패: ", "Failed: ") + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void findDuplicatesArchive() {
        if (entries.isEmpty()) { toast(t("먼저 압축파일을 열어 주세요", "Open an archive first")); return; }
        // TAR/GZ 항목은 CRC가 0이라 크기+CRC로 보면 같은 크기 파일이 전부 중복으로 나왔다.
        // ZIP이 아니면 풀어 둔 파일 내용을 해시해 비교한다.
        if (!"zip".equals(archiveKind)) {
            busy(true); status(t("중복 찾는 중…", "Finding duplicates…"));
            final List<EncryptedZip.EntryInfo> snapshot = new ArrayList<>(entries);
            final File dir = extractDir;
            new Thread(() -> {
                try {
                    Map<String, List<String>> byKey = new HashMap<>();
                    Map<Long, Integer> sizeCount = new HashMap<>();
                    for (EncryptedZip.EntryInfo e : snapshot)
                        if (!e.directory) sizeCount.put(e.size, sizeCount.getOrDefault(e.size, 0) + 1);
                    for (EncryptedZip.EntryInfo e : snapshot) {
                        if (e.directory || sizeCount.get(e.size) < 2) continue;
                        MessageDigest md = MessageDigest.getInstance("SHA-256");
                        File f = new File(dir, String.valueOf(e.localOffset));
                        try (InputStream in = new java.io.FileInputStream(f)) {
                            byte[] buf = new byte[65536]; int r;
                            while ((r = in.read(buf)) != -1) md.update(buf, 0, r);
                        }
                        String key = e.size + ":" + hex(md.digest());
                        List<String> l = byKey.get(key);
                        if (l == null) { l = new ArrayList<>(); byKey.put(key, l); }
                        l.add(e.name + " (" + fmtSize(e.size) + ")");
                    }
                    showDuplicateGroups(byKey, "SHA-256");
                } catch (Exception ex) {
                    status(t("중복 찾기 실패: ", "Failed: ") + ex.getMessage());
                } finally { busy(false); }
            }).start();
            return;
        }
        Map<String, List<String>> byKey = new HashMap<>();
        for (EncryptedZip.EntryInfo e : entries) {
            if (e.directory) continue;
            String key = e.size + ":" + e.crc;
            List<String> l = byKey.get(key);
            if (l == null) { l = new ArrayList<>(); byKey.put(key, l); }
            l.add(e.name + " (" + fmtSize(e.size) + ")");
        }
        showDuplicateGroups(byKey, t("크기+CRC", "size+CRC"));
    }

    void showDuplicateGroups(Map<String, List<String>> byKey, String basis) {
        StringBuilder sb = new StringBuilder();
        int groups = 0;
        for (List<String> l : byKey.values()) if (l.size() > 1) {
            groups++;
            sb.append("👯 ").append(String.join("\n   = ", l)).append("\n\n");
        }
        final int g = groups;
        final String msg = g == 0 ? t("중복 파일이 없어요 🎉", "No duplicates 🎉")
                : t("중복 ", "Duplicate groups: ") + g + " (" + basis + ")\n\n" + sb;
        runOnUiThread(() -> new AlertDialog.Builder(this)
                .setTitle("👯 " + t("압축파일 속 중복", "Duplicates in archive"))
                .setMessage(msg)
                .setPositiveButton(t("확인", "OK"), null).show());
    }

    void chooseSplitSize(Uri uri) {
        splitSource = uri;
        String[] labels = {"1 MB", "5 MB", "10 MB", "50 MB", "100 MB", "500 MB"};
        long[] sizes = {1048576L, 5242880L, 10485760L, 52428800L, 104857600L, 524288000L};
        new AlertDialog.Builder(this).setTitle("✂️ " + t("조각 크기", "Part size"))
                .setItems(labels, (d, which) -> {
                    splitSize = sizes[which];
                    toast(t("조각을 저장할 폴더를 골라 주세요", "Choose a folder for parts"));
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                    startActivityForResult(i, REQ_SPLIT_TREE);
                }).show();
    }

    void splitFile(Uri treeUri) {
        if (splitSource == null || splitSize <= 0) {
            toast(t("먼저 분할할 파일을 골라 주세요", "Pick a file to split first")); return;
        }
        busy(true); status(t("분할 중…", "Splitting…"));
        final Uri source = splitSource;
        final long partSize = splitSize;
        new Thread(() -> {
            List<Uri> created = new ArrayList<>();
            try {
                String name = nameSize(source)[0];
                String treeId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri treeDoc = DocumentsContract.buildDocumentUriUsingTree(treeUri, treeId);
                int part = 1; long inPart = 0; OutputStream os = null;
                try (InputStream in = getContentResolver().openInputStream(source)) {
                    if (in == null) throw new Exception("파일을 열 수 없어요");
                    byte[] buf = new byte[65536]; int r;
                    while ((r = in.read(buf)) != -1) {
                        int off = 0;
                        while (off < r) {
                            if (os == null) {
                                String pn = name + String.format(".%03d", part);
                                Uri doc = DocumentsContract.createDocument(
                                        getContentResolver(), treeDoc, "application/octet-stream", pn);
                                if (doc == null) throw new Exception("조각 파일을 만들 수 없어요: " + pn);
                                created.add(doc);
                                os = getContentResolver().openOutputStream(doc);
                                if (os == null) throw new Exception("조각 파일을 열 수 없어요: " + pn);
                                status("✂️ " + pn);
                                inPart = 0;
                            }
                            int w = (int) Math.min(r - off, partSize - inPart);
                            os.write(buf, off, w);
                            off += w; inPart += w;
                            if (inPart >= partSize) { os.close(); os = null; part++; }
                        }
                    }
                } finally { if (os != null) os.close(); }
                if (created.isEmpty()) {
                    // 빈 파일: .001 조각 하나를 만들어 병합으로 되돌릴 수 있게
                    Uri doc = DocumentsContract.createDocument(getContentResolver(), treeDoc,
                            "application/octet-stream", name + ".001");
                    if (doc == null) throw new Exception("조각 파일을 만들 수 없어요");
                    created.add(doc);
                    OutputStream empty = getContentResolver().openOutputStream(doc);
                    if (empty != null) empty.close();
                }
                // 정확히 나눠떨어지면 part가 실제 조각 수보다 1 크다. 만든 개수로 보고.
                status("🎉 " + t("분할 완료: 조각 ", "Split done: ") + created.size() + t("개", " parts"));
                addHistory("파일 분할 · " + name + " · " + created.size() + "조각");
                celebrate();
            } catch (Exception e) {
                for (Uri doc : created) {
                    try { DocumentsContract.deleteDocument(getContentResolver(), doc); }
                    catch (Exception ignored) {}
                }
                status(t("분할 실패: ", "Split failed: ") + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    /** "이름.001" -> {이름, 1}. 조각 번호가 없으면 null. */
    static Object[] partInfo(String name) {
        int dot = name.lastIndexOf('.');
        if (dot <= 0 || dot == name.length() - 1) return null;
        String tail = name.substring(dot + 1);
        for (int i = 0; i < tail.length(); i++)
            if (!Character.isDigit(tail.charAt(i))) return null;
        try { return new Object[]{name.substring(0, dot), Integer.parseInt(tail)}; }
        catch (NumberFormatException e) { return null; }
    }

    void mergeFiles(Uri out) {
        busy(true); status(t("병합 중…", "Merging…"));
        final List<Uri> parts = new ArrayList<>(mergeParts);
        new Thread(() -> {
            try {
                // 이름순 정렬은 .1000·.2 같은 번호에서 어긋난다. 끝 번호로 정렬·검증.
                List<Object[]> infos = new ArrayList<>();
                for (Uri u : parts) {
                    String nm = nameSize(u)[0];
                    Object[] info = partInfo(nm);
                    if (info == null)
                        throw new Exception(t("조각 번호(.001 등)가 없는 파일이 섞였어요: ",
                                "Not a split part: ") + nm);
                    infos.add(new Object[]{u, info[0], info[1], nm});
                }
                Collections.sort(infos, (a, b) ->
                        Integer.compare((Integer) a[2], (Integer) b[2]));
                String base = (String) infos.get(0)[1];
                for (int i = 0; i < infos.size(); i++) {
                    if (!base.equalsIgnoreCase((String) infos.get(i)[1]))
                        throw new Exception(t("다른 파일의 조각이 섞였어요: ",
                                "Parts from different files: ") + infos.get(i)[3]);
                    int num = (Integer) infos.get(i)[2];
                    if (num != i + 1)
                        throw new Exception(t("조각이 빠졌거나 겹쳤어요. ", "Missing or duplicate part. ")
                                + (i + 1) + t("번이 필요해요 (고른 것: ", " needed (got: ")
                                + infos.get(i)[3] + ")");
                }
                try (OutputStream os = getContentResolver().openOutputStream(out)) {
                    if (os == null) throw new Exception("병합 파일을 열 수 없어요");
                    byte[] buf = new byte[65536];
                    for (int i = 0; i < infos.size(); i++) {
                        status("🧩 " + infos.get(i)[3]);
                        try (InputStream in = getContentResolver()
                                .openInputStream((Uri) infos.get(i)[0])) {
                            if (in == null) throw new Exception("조각을 열 수 없어요: " + infos.get(i)[3]);
                            int r; while ((r = in.read(buf)) != -1) os.write(buf, 0, r);
                        }
                        setPercent((i + 1) * 100 / infos.size());
                    }
                }
                status("🎉 " + t("병합 완료: 조각 ", "Merge done: ") + infos.size() + t("개", " parts"));
                addHistory("분할 병합 · " + infos.size() + "조각");
                celebrate();
            } catch (Exception e) {
                try { DocumentsContract.deleteDocument(getContentResolver(), out); }
                catch (Exception ignored) {}
                status(t("병합 실패: ", "Merge failed: ") + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void refreshEntries() {
        if (entryList == null) return;
        String q = searchBox == null ? "" : searchBox.getText().toString().trim().toLowerCase(Locale.ROOT);
        shownEntries.clear();
        for (EncryptedZip.EntryInfo e : entries)
            if (q.isEmpty() || e.name.toLowerCase(Locale.ROOT).contains(q)) shownEntries.add(e);
        int sort = sortSpinner == null ? 0 : sortSpinner.getSelectedItemPosition();
        Collections.sort(shownEntries, (a, b) -> {
            if (a.directory != b.directory) return a.directory ? -1 : 1;
            if (sort == 1) return Long.compare(b.size, a.size);
            if (sort == 2) return Long.compare(a.size, b.size);
            return a.name.compareToIgnoreCase(b.name);
        });
        List<String[]> rows = new ArrayList<>();
        for (EncryptedZip.EntryInfo e : shownEntries) {
            rows.add(new String[]{iconFor(e.name), e.name,
                    e.directory ? "폴더" : fmtSize(e.size) + (e.encrypted ? "  🔒" : "")});
        }
        entryList.setAdapter(rowAdapter(rows));
        long totalSize = 0, totalComp = 0; int files = 0;
        Map<String, Long> byExt = new HashMap<>();
        for (EncryptedZip.EntryInfo e : entries) {
            if (e.directory) continue;
            files++; totalSize += Math.max(0, e.size); totalComp += Math.max(0, e.compressedSize);
            String ext = "기타";
            String baseName = e.name.substring(e.name.lastIndexOf('/') + 1);
            int dot = baseName.lastIndexOf('.');
            if (dot > 0 && dot < baseName.length() - 1)
                ext = baseName.substring(dot + 1).toLowerCase(Locale.ROOT);
            byExt.put(ext, byExt.getOrDefault(ext, 0L) + Math.max(0, e.size));
        }
        zipInfo.setText(zipUri == null ? "고른 ZIP 없음"
                : "✅ " + zipName + " · 항목 " + entries.size() + "개"
                + (EncryptedZip.anyEncrypted(entries) ? " · 🔒 비밀번호 ZIP" : ""));
        if (zipUri != null && files > 0) {
            int ratio = totalSize > 0 ? (int) (100 - totalComp * 100 / totalSize) : 0;
            statsView.setText("📊 파일 " + files + "개 · 원래 " + fmtSize(totalSize)
                    + " → 압축 " + fmtSize(totalComp)
                    + (ratio >= 0 ? " (" + ratio + "% 절약)" : " (" + (-ratio) + "% 커짐)"));
            List<Map.Entry<String, Long>> sorted = new ArrayList<>(byExt.entrySet());
            Collections.sort(sorted, (a, b) -> Long.compare(b.getValue(), a.getValue()));
            List<String> labels = new ArrayList<>(); List<Long> values = new ArrayList<>();
            for (int i = 0; i < Math.min(6, sorted.size()); i++) {
                labels.add("." + sorted.get(i).getKey());
                values.add(sorted.get(i).getValue());
            }
            chart.setData(labels, values);
        } else {
            statsView.setText("");
            chart.setData(new ArrayList<>(), new ArrayList<>());
        }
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

    // ---------- 만들기 ----------
    void pickFiles() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        startActivityForResult(i, REQ_PICK_FILES);
    }

    void addPicked(Uri u, String entryName) {
        String[] ns = nameSize(u);
        Picked p = new Picked();
        p.uri = u; p.name = ns[0];
        p.entryName = entryName != null ? entryName : ns[0];
        p.size = Long.parseLong(ns[1]);
        picked.add(p);
        refreshLists();
    }

    void addFolder(Uri treeUri) {
        busy(true); status("폴더 읽는 중…");
        new Thread(() -> {
            try {
                String rootId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri rootDoc = DocumentsContract.buildDocumentUriUsingTree(treeUri, rootId);
                String rootName = docName(rootDoc);
                List<Picked> found = new ArrayList<>();
                walkTree(treeUri, rootId, rootName, found);
                runOnUiThread(() -> { picked.addAll(found); refreshLists(); });
                status("폴더에서 " + found.size() + "개 항목을 담았어요");
            } catch (Exception e) {
                status("폴더 읽기 실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    String docName(Uri docUri) {
        try (Cursor c = getContentResolver().query(docUri,
                new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) {}
        return "폴더";
    }

    /** @return 이 폴더 아래에서 담은 항목 수 (빈 폴더 보존 판단용) */
    int walkTree(Uri treeUri, String parentId, String prefix, List<Picked> out) {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentId);
        int added = 0;
        try (Cursor c = getContentResolver().query(children, new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE,
                DocumentsContract.Document.COLUMN_SIZE}, null, null, null)) {
            if (c == null) return 0;
            while (c.moveToNext()) {
                String id = c.getString(0), name = c.getString(1), mime = c.getString(2);
                if (name == null || name.isEmpty()) continue;
                long size = c.isNull(3) ? -1 : c.getLong(3);
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    int sub = walkTree(treeUri, id, prefix + "/" + name, out);
                    if (sub == 0) {
                        // 빈 폴더도 압축에 남긴다
                        Picked p = new Picked();
                        p.uri = null; p.name = name;
                        p.entryName = prefix + "/" + name + "/"; p.size = 0;
                        out.add(p); added++;
                    } else added += sub;
                } else {
                    Picked p = new Picked();
                    p.uri = DocumentsContract.buildDocumentUriUsingTree(treeUri, id);
                    p.name = name; p.entryName = prefix + "/" + name; p.size = size;
                    out.add(p); added++;
                }
            }
        } catch (Exception ignored) {}
        return added;
    }

    void createZip() {
        if (picked.isEmpty()) { toast("먼저 파일을 골라 주세요"); return; }
        if (usePassword.isChecked() && passwordBox.getText().toString().isEmpty()) {
            toast("비밀번호를 입력해 주세요"); return;
        }
        prefs.edit().putInt("level", levelSpinner.getSelectedItemPosition())
                .putInt("format", formatSpinner.getSelectedItemPosition()).apply();
        int fmt = formatSpinner.getSelectedItemPosition();
        if (fmt == 3 && (picked.size() != 1 || picked.get(0).uri == null)) {
            toast(t("GZ는 파일 1개만 압축해요", "GZ compresses a single file")); return;
        }
        if (fmt != 0 && usePassword.isChecked()) {
            toast(t("비밀번호는 ZIP 형식에서만 걸 수 있어요", "Password works with ZIP only")); return;
        }
        String base = "모음";
        if (picked.size() == 1) {
            String nm = picked.get(0).name;
            int dot = nm.lastIndexOf('.');
            base = dot > 0 ? nm.substring(0, dot) : nm; // ".hidden" 같은 이름 보존
            if (base.isEmpty()) base = "모음";
        }
        String[] exts = {".zip", ".tar", ".tar.gz", ".gz"};
        String[] mimes = {"application/zip", "application/x-tar", "application/gzip", "application/gzip"};
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(mimes[fmt]);
        i.putExtra(Intent.EXTRA_TITLE, (fmt == 3 ? picked.get(0).name : base) + exts[fmt]);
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

    byte[] readAll(Uri uri) throws Exception {
        try (InputStream in = getContentResolver().openInputStream(uri);
             ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[65536]; int r;
            while ((r = in.read(buf)) != -1) bos.write(buf, 0, r);
            return bos.toByteArray();
        }
    }

    void writeZip(Uri out) {
        busy(true); status("ZIP 만드는 중…");
        // 스레드에서 뷰·목록을 읽지 않는다 (만드는 동안 목록을 바꿔도 안전)
        final boolean withPw = usePassword.isChecked();
        final String pw = passwordBox.getText().toString();
        final int fmt = formatSpinner.getSelectedItemPosition();
        final int level = levelValue();
        final List<Picked> snapshot = new ArrayList<>(picked);
        new Thread(() -> {
            try {
                Set<String> used = new HashSet<>();
                List<String> names = new ArrayList<>();
                for (Picked p : snapshot) {
                    String name = p.entryName, entryName = name; int n = 2;
                    while (!used.add(entryName)) {
                        int slash = name.lastIndexOf('/');
                        int dot = name.lastIndexOf('.');
                        // 점이 폴더 이름에 있으면 파일명 뒤에 (2)를 붙인다
                        entryName = dot > slash + 1
                                ? name.substring(0, dot) + " (" + n++ + ")" + name.substring(dot)
                                : name.endsWith("/")
                                    ? name.substring(0, name.length() - 1) + " (" + n++ + ")/"
                                    : name + " (" + n++ + ")";
                    }
                    names.add(entryName);
                }
                try (OutputStream os = getContentResolver().openOutputStream(out)) {
                    if (os == null) throw new Exception("저장 파일을 열 수 없어요");
                    if (fmt == 1 || fmt == 2) {
                        OutputStream tos = fmt == 2 ? ArchiveFormats.gzipOut(os) : os;
                        for (int i = 0; i < snapshot.size(); i++) {
                            Picked pk = snapshot.get(i);
                            status("넣는 중: " + pk.name);
                            if (pk.uri == null) {
                                ArchiveFormats.writeTarDir(tos, names.get(i));
                            } else if (pk.size >= 0) {
                                try (InputStream in = getContentResolver().openInputStream(pk.uri)) {
                                    if (in == null) throw new Exception("파일을 열 수 없어요: " + pk.name);
                                    ArchiveFormats.writeTarEntry(tos, names.get(i), pk.size, in);
                                }
                            } else {
                                // 크기를 모르면 임시 파일로 먼저 받아 정확한 크기로 기록
                                File spool = File.createTempFile("tar-spool", ".bin", getCacheDir());
                                try {
                                    long sz = 0;
                                    try (InputStream in = getContentResolver().openInputStream(pk.uri);
                                         OutputStream so = new FileOutputStream(spool)) {
                                        if (in == null) throw new Exception("파일을 열 수 없어요: " + pk.name);
                                        byte[] buf = new byte[65536]; int r;
                                        while ((r = in.read(buf)) != -1) { so.write(buf, 0, r); sz += r; }
                                    }
                                    try (InputStream in = new java.io.FileInputStream(spool)) {
                                        ArchiveFormats.writeTarEntry(tos, names.get(i), sz, in);
                                    }
                                } finally { spool.delete(); }
                            }
                            setPercent((i + 1) * 100 / snapshot.size());
                        }
                        ArchiveFormats.finishTar(tos);
                        if (fmt == 2) tos.close();
                    } else if (fmt == 3) {
                        OutputStream gos = ArchiveFormats.gzipOut(os);
                        try (InputStream in = getContentResolver()
                                .openInputStream(snapshot.get(0).uri)) {
                            if (in == null) throw new Exception("파일을 열 수 없어요");
                            byte[] buf = new byte[65536]; int r;
                            while ((r = in.read(buf)) != -1) gos.write(buf, 0, r);
                        }
                        gos.close();
                        setPercent(100);
                    } else if (withPw) {
                        EncryptedZip.Writer w = new EncryptedZip.Writer(os, pw, level);
                        for (int i = 0; i < snapshot.size(); i++) {
                            Picked pk = snapshot.get(i);
                            status("🔒 넣는 중: " + pk.name);
                            if (pk.uri == null) {
                                w.addStream(names.get(i), 0, 0,
                                        new java.io.ByteArrayInputStream(new byte[0]));
                            } else {
                                // CRC·크기를 먼저 세고 스트리밍 암호화 (큰 파일도 메모리 안 씀)
                                java.util.zip.CRC32 crc = new java.util.zip.CRC32();
                                long sz = 0;
                                try (InputStream in = getContentResolver().openInputStream(pk.uri)) {
                                    if (in == null) throw new Exception("파일을 열 수 없어요: " + pk.name);
                                    byte[] buf = new byte[65536]; int r;
                                    while ((r = in.read(buf)) != -1) { crc.update(buf, 0, r); sz += r; }
                                }
                                try (InputStream in = getContentResolver().openInputStream(pk.uri)) {
                                    if (in == null) throw new Exception("파일을 열 수 없어요: " + pk.name);
                                    w.addStream(names.get(i), sz, crc.getValue(), in);
                                }
                            }
                            setPercent((i + 1) * 100 / snapshot.size());
                        }
                        w.finish();
                    } else {
                        try (ZipOutputStream zos = new ZipOutputStream(os)) {
                            zos.setLevel(level);
                            byte[] buf = new byte[65536];
                            for (int i = 0; i < snapshot.size(); i++) {
                                Picked pk = snapshot.get(i);
                                status("넣는 중: " + pk.name);
                                zos.putNextEntry(new ZipEntry(names.get(i)));
                                if (pk.uri != null) {
                                    try (InputStream in = getContentResolver().openInputStream(pk.uri)) {
                                        if (in == null) throw new Exception("파일을 열 수 없어요: " + pk.name);
                                        int r; while ((r = in.read(buf)) != -1) zos.write(buf, 0, r);
                                    }
                                }
                                zos.closeEntry();
                                setPercent((i + 1) * 100 / snapshot.size());
                            }
                            zos.finish();
                        }
                    }
                }
                lastCreatedZip = out;
                String outName = nameSize(out)[0];
                status("🎉 완료: " + outName + (withPw ? " (비밀번호 걸림)" : ""));
                addHistory("ZIP 만듦 · " + outName + " · 파일 " + snapshot.size() + "개"
                        + (withPw ? " · 🔒" : ""));
                celebrate();
            } catch (Exception e) {
                // 반쪽짜리 결과물이 완성본처럼 남지 않게 지운다
                try { DocumentsContract.deleteDocument(getContentResolver(), out); }
                catch (Exception ignored) {}
                status("실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void shareLastZip() {
        if (lastCreatedZip == null) { toast("먼저 ZIP을 만들어 주세요"); return; }
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType(mimeFor(nameSize(lastCreatedZip)[0]));
        i.putExtra(Intent.EXTRA_STREAM, lastCreatedZip);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivity(Intent.createChooser(i, "ZIP 공유하기"));
    }

    // ---------- 풀기 ----------
    void pickZip() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                "application/zip", "application/x-zip-compressed", "application/octet-stream",
                "application/x-tar", "application/gzip", "application/x-gzip"});
        startActivityForResult(i, REQ_PICK_ZIP);
    }

    static void deleteRecursive(File f) {
        if (f == null || !f.exists()) return;
        if (f.isDirectory()) {
            File[] kids = f.listFiles();
            if (kids != null) for (File k : kids) deleteRecursive(k);
        }
        f.delete();
    }

    void openZip(Uri uri) {
        busy(true); status("ZIP 여는 중…");
        final int generation = ++openGeneration;
        new Thread(() -> {
            // 새 파일을 별도 임시 공간에 열어 보고, 성공했을 때만 현재 열린 것으로 교체.
            // (실패하면 옛 압축파일이 남아 "전부 풀기"가 엉뚱한 걸 푸는 일이 있었다.)
            File tmp = new File(getCacheDir(), "opened-" + generation + ".zip");
            File staging = new File(getCacheDir(), "archive-entries-" + generation);
            try {
                try (InputStream in = getContentResolver().openInputStream(uri);
                     OutputStream os = new FileOutputStream(tmp)) {
                    if (in == null) throw new Exception("파일을 열 수 없어요");
                    byte[] buf = new byte[65536]; int r;
                    while ((r = in.read(buf)) != -1) os.write(buf, 0, r);
                }
                if (ArchiveFormats.isRar(tmp) || ArchiveFormats.is7z(tmp))
                    throw new Exception(t("RAR·7z는 전용 라이브러리가 필요해 아직 열 수 없어요",
                            "RAR/7z cannot be opened yet"));
                List<EncryptedZip.EntryInfo> list;
                String kind;
                if (ArchiveFormats.isGzip(tmp)) {
                    File inner = new File(getCacheDir(), "inner-" + generation + ".bin");
                    try {
                        ArchiveFormats.gunzip(tmp, inner);
                        if (ArchiveFormats.isTar(inner)) {
                            kind = "targz";
                            list = ArchiveFormats.listTar(inner, staging);
                        } else {
                            kind = "gz";
                            String nm = nameSize(uri)[0].replaceFirst("(?i)\\.gz$", "");
                            if (nm.isEmpty()) nm = "파일";
                            EncryptedZip.EntryInfo e = new EncryptedZip.EntryInfo();
                            e.name = nm; e.size = inner.length(); e.compressedSize = tmp.length();
                            e.localOffset = 0;
                            staging.mkdirs();
                            try (InputStream in = new java.io.FileInputStream(inner);
                                 OutputStream os2 = new FileOutputStream(new File(staging, "0"))) {
                                byte[] buf = new byte[65536]; int r;
                                while ((r = in.read(buf)) != -1) os2.write(buf, 0, r);
                            }
                            list = new ArrayList<>(); list.add(e);
                        }
                    } finally { inner.delete(); }
                } else if (ArchiveFormats.isTar(tmp)) {
                    kind = "tar";
                    list = ArchiveFormats.listTar(tmp, staging);
                } else {
                    kind = "zip";
                    list = EncryptedZip.list(tmp);
                }
                if (generation != openGeneration) { // 그사이 다른 파일을 열었으면 버린다
                    tmp.delete(); deleteRecursive(staging);
                    return;
                }
                File oldTmp = zipTemp;
                File oldDir = extractDir;
                zipUri = uri; zipTemp = tmp; extractDir = staging; archiveKind = kind;
                zipName = nameSize(uri)[0];
                if (persist(uri)) addStored("recents", zipName, uri, 10);
                runOnUiThread(() -> {
                    entries.clear(); entries.addAll(list);
                    refreshLists();
                });
                if (oldTmp != null && !oldTmp.equals(tmp)) oldTmp.delete();
                if (oldDir != null && !oldDir.equals(staging)) deleteRecursive(oldDir);
                status("열었어요: " + zipName + " (" + list.size() + "개)"
                        + (EncryptedZip.anyEncrypted(list) ? " · 🔒 비밀번호 필요" : ""));
            } catch (Exception e) {
                tmp.delete(); deleteRecursive(staging);
                if (generation == openGeneration) {
                    // 실패한 열기 뒤에는 열린 파일이 없는 상태로 (옛것을 풀지 않게)
                    File oldTmp = zipTemp; File oldDir = extractDir;
                    zipUri = null; zipTemp = null; extractDir = null; zipName = "";
                    runOnUiThread(() -> { entries.clear(); refreshLists(); });
                    if (oldTmp != null) oldTmp.delete();
                    deleteRecursive(oldDir);
                }
                status("ZIP을 열 수 없어요: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    String openPassword() { return openPasswordBox.getText().toString(); }

    /** 항목을 스트림으로 꺼낸다 (큰 파일도 메모리 안 씀). */
    void entryTo(EncryptedZip.EntryInfo e, OutputStream out) throws Exception {
        if (!"zip".equals(archiveKind)) {
            File f = new File(extractDir, String.valueOf(e.localOffset));
            try (InputStream in = new java.io.FileInputStream(f)) {
                byte[] buf = new byte[65536]; int r;
                while ((r = in.read(buf)) != -1) out.write(buf, 0, r);
            }
            return;
        }
        EncryptedZip.readEntryTo(zipTemp, e, openPassword(), out);
    }

    byte[] entryBytes(EncryptedZip.EntryInfo e) throws Exception {
        if (e.size > 64L * 1024 * 1024)
            throw new Exception("파일이 커서 한 번에 읽을 수 없어요. 꺼내기로 저장해 주세요");
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        entryTo(e, bos);
        return bos.toByteArray();
    }

    /** 앞부분만 메모리에 담고 나머지는 버리며 끝까지 검증한다 (미리보기용). */
    byte[] entryPrefix(EncryptedZip.EntryInfo e, int max) throws Exception {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        OutputStream capped = new OutputStream() {
            public void write(int b) { if (bos.size() < max) bos.write(b); }
            public void write(byte[] b, int off, int len) {
                int keep = Math.min(len, max - bos.size());
                if (keep > 0) bos.write(b, off, keep);
            }
        };
        entryTo(e, capped);
        return bos.toByteArray();
    }

    void entryMenu(EncryptedZip.EntryInfo e) {
        if (e.directory) { toast("폴더예요"); return; }
        String[] items = {"👁️ 미리보기", "💾 이 파일만 꺼내기", "🚀 꺼내서 바로 열기", "📤 공유하기"};
        new AlertDialog.Builder(this).setTitle(iconFor(e.name) + " " + e.name)
                .setItems(items, (d, which) -> {
                    if (which == 0) previewEntry(e);
                    else if (which == 1) {
                        pendingEntry = e;
                        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                        i.addCategory(Intent.CATEGORY_OPENABLE);
                        i.setType("*/*");
                        i.putExtra(Intent.EXTRA_TITLE, new File(e.name).getName());
                        startActivityForResult(i, REQ_EXTRACT_ONE);
                    } else if (which == 2) openEntryExternal(e);
                    else shareEntry(e);
                }).show();
    }

    void previewEntry(EncryptedZip.EntryInfo e) {
        busy(true);
        new Thread(() -> {
            try {
                String n = e.name.toLowerCase(Locale.ROOT);
                boolean image = n.matches(".*\\.(png|jpg|jpeg|gif|webp|bmp)$");
                boolean text = n.matches(".*\\.(txt|md|log|json|xml|csv|html|java|kt|js|css)$");
                if (!image && !text) {
                    status("미리보기를 지원하지 않는 파일이에요. 꺼내서 열어 보세요");
                    return;
                }
                if (image && e.size > 32L * 1024 * 1024) {
                    status("이미지가 커서 미리보기 대신 꺼내서 열어 보세요");
                    return;
                }
                byte[] data = image ? entryBytes(e) : entryPrefix(e, 65536);
                runOnUiThread(() -> {
                    if (image) {
                        // 큰 사진은 줄여서 디코딩 (원본 그대로면 메모리 부족으로 죽었다)
                        BitmapFactory.Options bounds = new BitmapFactory.Options();
                        bounds.inJustDecodeBounds = true;
                        BitmapFactory.decodeByteArray(data, 0, data.length, bounds);
                        BitmapFactory.Options opt = new BitmapFactory.Options();
                        opt.inSampleSize = 1;
                        while (Math.max(bounds.outWidth, bounds.outHeight) / opt.inSampleSize > 2048)
                            opt.inSampleSize *= 2;
                        Bitmap bmp = BitmapFactory.decodeByteArray(data, 0, data.length, opt);
                        if (bmp == null) { toast("이미지를 읽을 수 없어요"); return; }
                        ImageView iv = new ImageView(this);
                        iv.setImageBitmap(bmp);
                        iv.setAdjustViewBounds(true);
                        iv.setScaleX(0.85f); iv.setScaleY(0.85f); iv.setAlpha(0f);
                        iv.animate().scaleX(1).scaleY(1).alpha(1).setDuration(380)
                                .setInterpolator(new OvershootInterpolator(1.4f)).start();
                        new AlertDialog.Builder(this).setTitle(e.name).setView(iv)
                                .setPositiveButton("닫기", null).show();
                    } else {
                        String txt = new String(data, java.nio.charset.Charset.forName("UTF-8"));
                        if (txt.length() > 8000) txt = txt.substring(0, 8000) + "\n…(이하 생략)";
                        if (e.size > data.length) txt += "\n…(앞부분만 보여요)";
                        TextView t = tv(txt, 13, fg, false);
                        t.setPadding(dp(18), dp(12), dp(18), dp(12));
                        t.setTextIsSelectable(true);
                        ScrollView sv = new ScrollView(this); sv.addView(t);
                        new AlertDialog.Builder(this).setTitle(e.name).setView(sv)
                                .setPositiveButton("닫기", null).show();
                    }
                });
            } catch (Exception ex) {
                status("미리보기 실패: " + ex.getMessage());
            } finally { busy(false); }
        }).start();
    }

    File extractToCache(EncryptedZip.EntryInfo e) throws Exception {
        String base = new File(e.name.replace('\\', '/')).getName();
        if (base.isEmpty() || ".".equals(base) || "..".equals(base)) base = "file";
        // 같은 이름 항목끼리 덮어쓰지 않게 매번 새 폴더에
        File dir = new File(new File(getCacheDir(), "share"),
                String.valueOf(System.currentTimeMillis()));
        dir.mkdirs();
        File f = new File(dir, base);
        try (OutputStream os = new FileOutputStream(f)) { entryTo(e, os); }
        catch (Exception ex) { f.delete(); throw ex; }
        return f;
    }

    Uri shareUri(File f) {
        return Uri.parse("content://com.museedle.zipmoa.share/"
                + Uri.encode(f.getParentFile().getName()) + "/" + Uri.encode(f.getName()));
    }

    String mimeFor(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".png")) return "image/png";
        if (n.matches(".*\\.(jpg|jpeg)$")) return "image/jpeg";
        if (n.endsWith(".pdf")) return "application/pdf";
        if (n.endsWith(".zip")) return "application/zip";
        if (n.endsWith(".tar")) return "application/x-tar";
        if (n.endsWith(".gz") || n.endsWith(".tgz")) return "application/gzip";
        if (n.endsWith(".mp4")) return "video/mp4";
        if (n.endsWith(".mp3")) return "audio/mpeg";
        if (n.matches(".*\\.(txt|md|log)$")) return "text/plain";
        return "*/*";
    }

    void openEntryExternal(EncryptedZip.EntryInfo e) {
        busy(true);
        new Thread(() -> {
            try {
                File f = extractToCache(e);
                runOnUiThread(() -> {
                    Intent i = new Intent(Intent.ACTION_VIEW);
                    i.setDataAndType(shareUri(f), mimeFor(e.name));
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try { startActivity(i); }
                    catch (Exception ex) { toast("열 수 있는 앱이 없어요"); }
                });
                addHistory("열어 봄 · " + e.name);
            } catch (Exception ex) {
                status("열기 실패: " + ex.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void shareEntry(EncryptedZip.EntryInfo e) {
        busy(true);
        new Thread(() -> {
            try {
                File f = extractToCache(e);
                runOnUiThread(() -> {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType(mimeFor(e.name));
                    i.putExtra(Intent.EXTRA_STREAM, shareUri(f));
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(i, "공유하기"));
                });
            } catch (Exception ex) {
                status("공유 실패: " + ex.getMessage());
            } finally { busy(false); }
        }).start();
    }

    static String safeName(String name) {
        // ".."·"."·빈 조각을 전부 제거 (예전엔 a/../../b가 a/../b로 남아 있었다)
        StringBuilder sb = new StringBuilder();
        for (String part : name.replace('\\', '/').split("/")) {
            if (part.isEmpty() || ".".equals(part) || "..".equals(part)) continue;
            if (sb.length() > 0) sb.append('/');
            sb.append(part);
        }
        return sb.toString();
    }

    Uri findChild(Uri treeUri, Uri parentDocUri, String name) {
        String parentId = DocumentsContract.getDocumentId(parentDocUri);
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentId);
        try (Cursor c = getContentResolver().query(children, new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE}, null, null, null)) {
            if (c != null) while (c.moveToNext()) {
                if (name.equals(c.getString(1))
                        && DocumentsContract.Document.MIME_TYPE_DIR.equals(c.getString(2)))
                    return DocumentsContract.buildDocumentUriUsingTree(treeUri, c.getString(0));
            }
        } catch (Exception ignored) {}
        return null;
    }

    Uri ensureDir(Uri treeUri, Uri parent, String name) throws Exception {
        Uri found = findChild(treeUri, parent, name);
        if (found != null) return found;
        Uri made = DocumentsContract.createDocument(getContentResolver(), parent,
                DocumentsContract.Document.MIME_TYPE_DIR, name);
        if (made == null) throw new Exception("폴더를 만들 수 없어요: " + name);
        return made;
    }

    /** 이미 있으면 (2), (3)… 새 폴더를 만든다 (일괄 풀기 폴더 충돌 방지). */
    Uri ensureUniqueDir(Uri treeUri, Uri parent, String name) throws Exception {
        if (findChild(treeUri, parent, name) == null) return ensureDir(treeUri, parent, name);
        for (int n = 2; n < 1000; n++) {
            String candidate = name + " (" + n + ")";
            if (findChild(treeUri, parent, candidate) == null)
                return ensureDir(treeUri, parent, candidate);
        }
        throw new Exception("폴더를 만들 수 없어요: " + name);
    }

    interface EntryWriter { void write(EncryptedZip.EntryInfo e, OutputStream os) throws Exception; }

    /** 항목들을 트리에 푼다. @return {성공, 실패} — 실패한 파일은 반쪽 문서를 지우고 계속. */
    int[] extractEntriesToTree(List<EncryptedZip.EntryInfo> list, Uri treeUri, Uri baseDoc,
                               EntryWriter writer) throws Exception {
        int done = 0, failed = 0, total = 0;
        String firstError = null;
        for (EncryptedZip.EntryInfo e : list) if (!e.directory) total++;
        for (EncryptedZip.EntryInfo e : list) {
            String path = safeName(e.name);
            if (path.isEmpty()) continue;
            String[] parts = path.split("/");
            Uri parent = baseDoc;
            int dirCount = e.directory ? parts.length : parts.length - 1;
            for (int i = 0; i < dirCount; i++)
                parent = ensureDir(treeUri, parent, parts[i]);
            if (e.directory) continue;
            Uri doc = DocumentsContract.createDocument(getContentResolver(), parent,
                    "application/octet-stream", parts[parts.length - 1]);
            if (doc == null) { failed++; continue; }
            status("꺼내는 중: " + path);
            try (OutputStream os = getContentResolver().openOutputStream(doc)) {
                if (os == null) throw new Exception("파일을 만들 수 없어요: " + path);
                writer.write(e, os);
                done++;
            } catch (Exception ex) {
                failed++;
                if (firstError == null) firstError = ex.getMessage();
                try { DocumentsContract.deleteDocument(getContentResolver(), doc); }
                catch (Exception ignored) {}
            }
            if (total > 0) setPercent((done + failed) * 100 / total);
        }
        if (failed > 0 && done == 0)
            throw new Exception(firstError == null ? "풀지 못했어요" : firstError);
        if (failed > 0)
            status("⚠️ 파일 " + failed + "개는 풀지 못했어요: " + firstError);
        return new int[]{done, failed};
    }

    /** 임의의 압축 파일(ZIP/TAR/TAR.GZ/GZ)을 트리에 푼다 (일괄 풀기용, 현재 열린 것과 무관). */
    int[] extractArchiveFileToTree(File archive, String displayName, Uri treeUri, Uri baseDoc,
                                   String password) throws Exception {
        if (ArchiveFormats.isRar(archive) || ArchiveFormats.is7z(archive))
            throw new Exception(t("RAR·7z는 아직 열 수 없어요", "RAR/7z cannot be opened yet"));
        File staging = new File(getCacheDir(), "batch-entries-" + System.nanoTime());
        try {
            if (ArchiveFormats.isGzip(archive)) {
                File inner = new File(getCacheDir(), "batch-inner-" + System.nanoTime() + ".bin");
                try {
                    ArchiveFormats.gunzip(archive, inner);
                    if (ArchiveFormats.isTar(inner)) {
                        List<EncryptedZip.EntryInfo> list = ArchiveFormats.listTar(inner, staging);
                        return extractEntriesToTree(list, treeUri, baseDoc, (e, os) -> {
                            try (InputStream in = new java.io.FileInputStream(
                                    new File(staging, String.valueOf(e.localOffset)))) {
                                byte[] buf = new byte[65536]; int r;
                                while ((r = in.read(buf)) != -1) os.write(buf, 0, r);
                            }
                        });
                    }
                    String nm = displayName.replaceFirst("(?i)\\.gz$", "");
                    if (nm.isEmpty()) nm = "파일";
                    EncryptedZip.EntryInfo e = new EncryptedZip.EntryInfo();
                    e.name = nm; e.size = inner.length(); e.localOffset = 0;
                    List<EncryptedZip.EntryInfo> list = new ArrayList<>(); list.add(e);
                    return extractEntriesToTree(list, treeUri, baseDoc, (en, os) -> {
                        try (InputStream in = new java.io.FileInputStream(inner)) {
                            byte[] buf = new byte[65536]; int r;
                            while ((r = in.read(buf)) != -1) os.write(buf, 0, r);
                        }
                    });
                } finally { inner.delete(); }
            }
            if (ArchiveFormats.isTar(archive)) {
                List<EncryptedZip.EntryInfo> list = ArchiveFormats.listTar(archive, staging);
                return extractEntriesToTree(list, treeUri, baseDoc, (e, os) -> {
                    try (InputStream in = new java.io.FileInputStream(
                            new File(staging, String.valueOf(e.localOffset)))) {
                        byte[] buf = new byte[65536]; int r;
                        while ((r = in.read(buf)) != -1) os.write(buf, 0, r);
                    }
                });
            }
            List<EncryptedZip.EntryInfo> list = EncryptedZip.list(archive);
            return extractEntriesToTree(list, treeUri, baseDoc,
                    (e, os) -> EncryptedZip.readEntryTo(archive, e, password, os));
        } finally {
            deleteRecursive(staging);
        }
    }

    void extractAll(Uri treeUri) {
        if (zipTemp == null) { toast("먼저 ZIP 파일을 골라 주세요"); return; }
        busy(true); status("압축 푸는 중…");
        final String pw = openPassword();
        final File archive = zipTemp;
        final String kind = archiveKind;
        final File dir = extractDir;
        final List<EncryptedZip.EntryInfo> snapshot = new ArrayList<>(entries);
        final String name = zipName;
        new Thread(() -> {
            try {
                String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri treeDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, treeDocId);
                int[] result;
                if ("zip".equals(kind)) {
                    result = extractEntriesToTree(snapshot, treeUri, treeDocUri,
                            (e, os) -> EncryptedZip.readEntryTo(archive, e, pw, os));
                } else {
                    result = extractEntriesToTree(snapshot, treeUri, treeDocUri, (e, os) -> {
                        try (InputStream in = new java.io.FileInputStream(
                                new File(dir, String.valueOf(e.localOffset)))) {
                            byte[] buf = new byte[65536]; int r;
                            while ((r = in.read(buf)) != -1) os.write(buf, 0, r);
                        }
                    });
                }
                status("🎉 전부 풀었어요: 파일 " + result[0] + "개"
                        + (result[1] > 0 ? " (실패 " + result[1] + "개)" : ""));
                addHistory("압축 풀음 · " + name + " · 파일 " + result[0] + "개");
                celebrate();
            } catch (Exception e) {
                status("풀기 실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void extractBatch(Uri treeUri) {
        busy(true); status("여러 ZIP 푸는 중…");
        final String pw = openPassword();
        final List<Uri> batch = new ArrayList<>(batchZips);
        new Thread(() -> {
            int totalDone = 0, failedArchives = 0;
            String firstError = null;
            try {
                String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri treeDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, treeDocId);
                for (int i = 0; i < batch.size(); i++) {
                    Uri u = batch.get(i);
                    String name = nameSize(u)[0];
                    status("푸는 중 (" + (i + 1) + "/" + batch.size() + "): " + name);
                    File tmp = new File(getCacheDir(), "batch-" + i + "-" + System.nanoTime() + ".bin");
                    try {
                        try (InputStream in = getContentResolver().openInputStream(u);
                             OutputStream os = new FileOutputStream(tmp)) {
                            if (in == null) throw new Exception("파일을 열 수 없어요: " + name);
                            byte[] buf = new byte[65536]; int r;
                            while ((r = in.read(buf)) != -1) os.write(buf, 0, r);
                        }
                        String folder = name;
                        int dot = folder.lastIndexOf('.');
                        if (dot > 0) folder = folder.substring(0, dot);
                        if (folder.toLowerCase(Locale.ROOT).endsWith(".tar"))
                            folder = folder.substring(0, folder.length() - 4);
                        if (folder.isEmpty()) folder = "압축파일";
                        Uri sub = ensureUniqueDir(treeUri, treeDocUri, folder);
                        int[] result = extractArchiveFileToTree(tmp, name, treeUri, sub, pw);
                        totalDone += result[0];
                    } catch (Exception ex) {
                        // 하나가 깨져도 나머지는 계속 푼다
                        failedArchives++;
                        if (firstError == null) firstError = name + ": " + ex.getMessage();
                    } finally {
                        tmp.delete();
                    }
                    setPercent((i + 1) * 100 / batch.size());
                }
                if (failedArchives == batch.size())
                    throw new Exception(firstError == null ? "풀지 못했어요" : firstError);
                status("🎉 압축파일 " + (batch.size() - failedArchives) + "개 풀었어요: 파일 "
                        + totalDone + "개"
                        + (failedArchives > 0 ? " (실패 " + failedArchives + "개: " + firstError + ")" : ""));
                addHistory("여러 ZIP 풀음 · " + batch.size() + "개 · 파일 " + totalDone + "개");
                celebrate();
            } catch (Exception e) {
                status("일괄 풀기 실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void extractOne(Uri out) {
        busy(true); status("꺼내는 중…");
        final EncryptedZip.EntryInfo entry = pendingEntry;
        new Thread(() -> {
            try {
                try (OutputStream os = getContentResolver().openOutputStream(out)) {
                    if (os == null) throw new Exception("저장 파일을 열 수 없어요");
                    entryTo(entry, os);
                }
                status("🎉 꺼냈어요: " + new File(entry.name).getName());
                addHistory("파일 꺼냄 · " + entry.name);
                celebrate();
            } catch (Exception e) {
                try { DocumentsContract.deleteDocument(getContentResolver(), out); }
                catch (Exception ignored) {}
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
                for (Uri u : uris) addPicked(u, null);
                status("파일 " + uris.size() + "개를 담았어요");
                break;
            }
            case REQ_PICK_FOLDER: if (data.getData() != null) addFolder(data.getData()); break;
            case REQ_CREATE_ZIP: if (data.getData() != null) writeZip(data.getData()); break;
            case REQ_PICK_ZIP: if (data.getData() != null) openZip(data.getData()); break;
            case REQ_PICK_TREE: if (data.getData() != null) extractAll(data.getData()); break;
            case REQ_EXTRACT_ONE: if (data.getData() != null && pendingEntry != null)
                extractOne(data.getData()); break;
            case REQ_PICK_MULTI_ZIP: {
                batchZips.clear();
                ClipData clip = data.getClipData();
                if (clip != null) for (int i = 0; i < clip.getItemCount(); i++)
                    batchZips.add(clip.getItemAt(i).getUri());
                else if (data.getData() != null) batchZips.add(data.getData());
                if (batchZips.isEmpty()) break;
                toast("ZIP " + batchZips.size() + "개 골랐어요. 풀 폴더를 골라 주세요");
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                startActivityForResult(i, REQ_BATCH_TREE);
                break;
            }
            case REQ_BATCH_TREE: if (data.getData() != null) extractBatch(data.getData()); break;
            case REQ_SPLIT_FILE: if (data.getData() != null) chooseSplitSize(data.getData()); break;
            case REQ_SPLIT_TREE: if (data.getData() != null) splitFile(data.getData()); break;
            case REQ_MERGE_PARTS: {
                mergeParts.clear();
                ClipData clip2 = data.getClipData();
                if (clip2 != null) for (int i = 0; i < clip2.getItemCount(); i++)
                    mergeParts.add(clip2.getItemAt(i).getUri());
                else if (data.getData() != null) mergeParts.add(data.getData());
                if (mergeParts.isEmpty()) break;
                String first = nameSize(mergeParts.get(0))[0]
                        .replaceFirst("\\.\\d{3}$", "");
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/octet-stream");
                i.putExtra(Intent.EXTRA_TITLE, first);
                startActivityForResult(i, REQ_MERGE_OUT);
                break;
            }
            case REQ_MERGE_OUT: if (data.getData() != null) mergeFiles(data.getData()); break;
            case REQ_HASH_FILE: if (data.getData() != null) showHash(data.getData()); break;
            case REQ_FAV_FOLDER: if (data.getData() != null) {
                persist(data.getData());
                String treeId = DocumentsContract.getTreeDocumentId(data.getData());
                Uri doc = DocumentsContract.buildDocumentUriUsingTree(data.getData(), treeId);
                addStored("favorites", docName(doc), data.getData(), 20);
                refreshLists();
                toast(t("즐겨찾기에 추가했어요 ⭐", "Favorite added ⭐"));
            } break;
            case REQ_BACKUP_DST: if (data.getData() != null) {
                persist(data.getData());
                String treeId = DocumentsContract.getTreeDocumentId(data.getData());
                Uri doc = DocumentsContract.buildDocumentUriUsingTree(data.getData(), treeId);
                prefs.edit().putString("backup_dst", data.getData().toString())
                        .putString("backup_dst_name", docName(doc)).apply();
                applyBackupInterval();
                buildUi(); refreshLists();
                toast(t("백업 폴더를 지정했어요", "Backup folder set"));
            } break;
        }
    }
}
