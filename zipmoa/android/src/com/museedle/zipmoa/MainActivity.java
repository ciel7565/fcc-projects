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

/**
 * 집모아 ZIP 1.1.0 — 실사 질감 디자인 + 모션그래픽 + 비밀번호 ZIP 등 전부.
 * SAF 기반, 한국어 UI.
 */
public class MainActivity extends Activity {
    static final int REQ_PICK_FILES = 1, REQ_CREATE_ZIP = 2, REQ_PICK_ZIP = 3,
            REQ_PICK_TREE = 4, REQ_EXTRACT_ONE = 5, REQ_PICK_FOLDER = 6,
            REQ_PICK_MULTI_ZIP = 7, REQ_BATCH_TREE = 8;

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
    final List<ValueAnimator> animators = new ArrayList<>();

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("zipmoa", MODE_PRIVATE);
        dark = prefs.getBoolean("dark", true);
        buildUi();
        Intent in = getIntent();
        if (in != null && Intent.ACTION_VIEW.equals(in.getAction()) && in.getData() != null)
            openZip(in.getData());
        if (in != null && Intent.ACTION_SEND.equals(in.getAction())) {
            Uri u = in.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) addPicked(u, null);
        }
        if (in != null && Intent.ACTION_SEND_MULTIPLE.equals(in.getAction())) {
            ArrayList<Uri> us = in.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (us != null) for (Uri u : us) addPicked(u, null);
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
        t.setText(s); t.setTextSize(size); t.setTextColor(color);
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
        bgTop = dark ? Color.parseColor("#14141E") : Color.parseColor("#E9E6FF");
        bgBottom = dark ? Color.parseColor("#0B2B30") : Color.parseColor("#D8F3F0");
        card = dark ? Color.parseColor("#1E1E28") : Color.WHITE;
        fg = dark ? Color.parseColor("#F4F3FF") : Color.parseColor("#1B1A26");
        sub = dark ? Color.parseColor("#A7A5C0") : Color.parseColor("#66637A");
        accent = Color.parseColor("#5B4BD6");
        accent2 = Color.parseColor("#0E7C86");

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
        TextView desc = tv("모으고 · 잠그고 · 풀고 · 나눠요", 16, Color.parseColor("#EDE9FF"), true);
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
        LinearLayout make = section("📦", "ZIP 만들기");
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
        levelSpinner.setSelection(prefs.getInt("level", 1));
        make.addView(levelSpinner);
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
        LinearLayout open = section("🎁", "ZIP 압축 풀기");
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
        LinearLayout hist = section("🕘", "최근 작업");
        historyList = new ListView(this);
        historyList.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(170)));
        historyList.setDivider(null);
        hist.addView(historyList);
        hist.addView(btn("🧹 기록 지우기", Color.parseColor("#8A87A3"), Color.parseColor("#6E6B8A"),
                v -> { prefs.edit().remove("history").apply(); refreshLists(); }));

        TextView foot = tv("집모아 ZIP 1.1.0 · 비밀번호 ZIP은 표준 암호화라 다른 앱에서도 열려요", 12, sub, false);
        foot.setGravity(Gravity.CENTER);
        foot.setPadding(dp(18), dp(10), dp(18), 0);
        root.addView(foot);

        confetti = new ConfettiView();
        frame.addView(confetti, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(frame);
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
        for (Picked p : picked) {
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
            int dot = e.name.lastIndexOf('.');
            if (dot > 0) ext = e.name.substring(dot + 1).toLowerCase(Locale.ROOT);
            byExt.put(ext, byExt.getOrDefault(ext, 0L) + Math.max(0, e.size));
        }
        zipInfo.setText(zipUri == null ? "고른 ZIP 없음"
                : "✅ " + zipName + " · 항목 " + entries.size() + "개"
                + (EncryptedZip.anyEncrypted(entries) ? " · 🔒 비밀번호 ZIP" : ""));
        if (zipUri != null && files > 0) {
            int ratio = totalSize > 0 ? (int) (100 - totalComp * 100 / totalSize) : 0;
            statsView.setText("📊 파일 " + files + "개 · 원래 " + fmtSize(totalSize)
                    + " → 압축 " + fmtSize(totalComp) + " (" + ratio + "% 절약)");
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
            int before = picked.size();
            try {
                String rootId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri rootDoc = DocumentsContract.buildDocumentUriUsingTree(treeUri, rootId);
                String rootName = docName(rootDoc);
                walkTree(treeUri, rootId, rootName);
                status("폴더에서 " + (picked.size() - before) + "개 파일을 담았어요");
                runOnUiThread(this::refreshLists);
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

    void walkTree(Uri treeUri, String parentId, String prefix) {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentId);
        try (Cursor c = getContentResolver().query(children, new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE,
                DocumentsContract.Document.COLUMN_SIZE}, null, null, null)) {
            if (c == null) return;
            while (c.moveToNext()) {
                String id = c.getString(0), name = c.getString(1), mime = c.getString(2);
                long size = c.isNull(3) ? -1 : c.getLong(3);
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    walkTree(treeUri, id, prefix + "/" + name);
                } else {
                    Picked p = new Picked();
                    p.uri = DocumentsContract.buildDocumentUriUsingTree(treeUri, id);
                    p.name = name; p.entryName = prefix + "/" + name; p.size = size;
                    picked.add(p);
                }
            }
        } catch (Exception ignored) {}
    }

    void createZip() {
        if (picked.isEmpty()) { toast("먼저 파일을 골라 주세요"); return; }
        if (usePassword.isChecked() && passwordBox.getText().toString().isEmpty()) {
            toast("비밀번호를 입력해 주세요"); return;
        }
        prefs.edit().putInt("level", levelSpinner.getSelectedItemPosition()).apply();
        String base = picked.size() == 1
                ? picked.get(0).name.replaceFirst("\\.[^.]+$", "") : "모음";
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

    byte[] readAll(Uri uri) throws Exception {
        try (InputStream in = getContentResolver().openInputStream(uri);
             ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[65536]; int r;
            while ((r = in.read(buf)) > 0) bos.write(buf, 0, r);
            return bos.toByteArray();
        }
    }

    void writeZip(Uri out) {
        busy(true); status("ZIP 만드는 중…");
        final boolean withPw = usePassword.isChecked();
        final String pw = passwordBox.getText().toString();
        new Thread(() -> {
            try {
                Set<String> used = new HashSet<>();
                List<String> names = new ArrayList<>();
                for (Picked p : picked) {
                    String name = p.entryName, entryName = name; int n = 2;
                    while (!used.add(entryName)) {
                        int dot = name.lastIndexOf('.');
                        entryName = dot > 0 ? name.substring(0, dot) + " (" + n++ + ")" + name.substring(dot)
                                : name + " (" + n++ + ")";
                    }
                    names.add(entryName);
                }
                try (OutputStream os = getContentResolver().openOutputStream(out)) {
                    if (withPw) {
                        EncryptedZip.Writer w = new EncryptedZip.Writer(os, pw, levelValue());
                        for (int i = 0; i < picked.size(); i++) {
                            status("🔒 넣는 중: " + picked.get(i).name);
                            w.add(names.get(i), readAll(picked.get(i).uri));
                            setPercent((i + 1) * 100 / picked.size());
                        }
                        w.finish();
                    } else {
                        try (ZipOutputStream zos = new ZipOutputStream(os)) {
                            zos.setLevel(levelValue());
                            byte[] buf = new byte[65536];
                            for (int i = 0; i < picked.size(); i++) {
                                status("넣는 중: " + picked.get(i).name);
                                zos.putNextEntry(new ZipEntry(names.get(i)));
                                try (InputStream in = getContentResolver().openInputStream(picked.get(i).uri)) {
                                    int r; while ((r = in.read(buf)) > 0) zos.write(buf, 0, r);
                                }
                                zos.closeEntry();
                                setPercent((i + 1) * 100 / picked.size());
                            }
                            zos.finish();
                        }
                    }
                }
                lastCreatedZip = out;
                String outName = nameSize(out)[0];
                status("🎉 완료: " + outName + (withPw ? " (비밀번호 걸림)" : ""));
                addHistory("ZIP 만듦 · " + outName + " · 파일 " + picked.size() + "개"
                        + (withPw ? " · 🔒" : ""));
                celebrate();
            } catch (Exception e) {
                status("실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void shareLastZip() {
        if (lastCreatedZip == null) { toast("먼저 ZIP을 만들어 주세요"); return; }
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("application/zip");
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
                "application/zip", "application/x-zip-compressed", "application/octet-stream"});
        startActivityForResult(i, REQ_PICK_ZIP);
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
                List<EncryptedZip.EntryInfo> list = EncryptedZip.list(tmp);
                zipUri = uri; zipTemp = tmp;
                zipName = nameSize(uri)[0];
                entries.clear(); entries.addAll(list);
                status("열었어요: " + zipName + " (" + list.size() + "개)"
                        + (EncryptedZip.anyEncrypted(list) ? " · 🔒 비밀번호 필요" : ""));
                runOnUiThread(this::refreshLists);
            } catch (Exception e) {
                status("ZIP을 열 수 없어요: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    String openPassword() { return openPasswordBox.getText().toString(); }

    byte[] entryBytes(EncryptedZip.EntryInfo e) throws Exception {
        if (e.encrypted || e.method != 8 && e.method != 0)
            return EncryptedZip.readEntry(zipTemp, e, openPassword());
        // 일반 ZIP도 같은 경로로 읽어 CRC 검증
        return EncryptedZip.readEntry(zipTemp, e, openPassword());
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
                byte[] data = entryBytes(e);
                String n = e.name.toLowerCase(Locale.ROOT);
                runOnUiThread(() -> {
                    if (n.matches(".*\\.(png|jpg|jpeg|gif|webp|bmp)$")) {
                        Bitmap bmp = BitmapFactory.decodeByteArray(data, 0, data.length);
                        if (bmp == null) { toast("이미지를 읽을 수 없어요"); return; }
                        ImageView iv = new ImageView(this);
                        iv.setImageBitmap(bmp);
                        iv.setAdjustViewBounds(true);
                        iv.setScaleX(0.85f); iv.setScaleY(0.85f); iv.setAlpha(0f);
                        iv.animate().scaleX(1).scaleY(1).alpha(1).setDuration(380)
                                .setInterpolator(new OvershootInterpolator(1.4f)).start();
                        new AlertDialog.Builder(this).setTitle(e.name).setView(iv)
                                .setPositiveButton("닫기", null).show();
                    } else if (n.matches(".*\\.(txt|md|log|json|xml|csv|html|java|kt|js|css)$")
                            || data.length < 200000) {
                        String text = new String(data, java.nio.charset.Charset.forName("UTF-8"));
                        if (text.length() > 8000) text = text.substring(0, 8000) + "\n…(이하 생략)";
                        TextView t = tv(text, 13, fg, false);
                        t.setPadding(dp(18), dp(12), dp(18), dp(12));
                        t.setTextIsSelectable(true);
                        ScrollView sv = new ScrollView(this); sv.addView(t);
                        new AlertDialog.Builder(this).setTitle(e.name).setView(sv)
                                .setPositiveButton("닫기", null).show();
                    } else {
                        toast("미리보기를 지원하지 않는 파일이에요");
                    }
                });
            } catch (Exception ex) {
                status("미리보기 실패: " + ex.getMessage());
            } finally { busy(false); }
        }).start();
    }

    File extractToCache(EncryptedZip.EntryInfo e) throws Exception {
        File dir = new File(getCacheDir(), "share");
        dir.mkdirs();
        File f = new File(dir, new File(e.name).getName());
        try (OutputStream os = new FileOutputStream(f)) { os.write(entryBytes(e)); }
        return f;
    }

    Uri shareUri(File f) {
        return Uri.parse("content://com.museedle.zipmoa.share/" + Uri.encode(f.getName()));
    }

    String mimeFor(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".png")) return "image/png";
        if (n.matches(".*\\.(jpg|jpeg)$")) return "image/jpeg";
        if (n.endsWith(".pdf")) return "application/pdf";
        if (n.endsWith(".zip")) return "application/zip";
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
        String n = name.replace('\\', '/');
        while (n.startsWith("/") || n.startsWith("../")) n = n.substring(n.indexOf('/') + 1);
        return n.replace("/../", "/");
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

    Uri ensureDir(Uri treeUri, Uri parent, String name) throws Exception {
        Uri found = findChild(treeUri, parent, name);
        if (found != null) return found;
        return DocumentsContract.createDocument(getContentResolver(), parent,
                DocumentsContract.Document.MIME_TYPE_DIR, name);
    }

    int extractZipToTree(File zipFile, Uri treeUri, Uri baseDoc, String password) throws Exception {
        List<EncryptedZip.EntryInfo> list = EncryptedZip.list(zipFile);
        int done = 0, total = 0;
        for (EncryptedZip.EntryInfo e : list) if (!e.directory) total++;
        for (EncryptedZip.EntryInfo e : list) {
            String path = safeName(e.name);
            if (path.isEmpty()) continue;
            String[] parts = path.split("/");
            Uri parent = baseDoc;
            int dirCount = e.directory ? parts.length : parts.length - 1;
            for (int i = 0; i < dirCount; i++) {
                if (parts[i].isEmpty()) continue;
                parent = ensureDir(treeUri, parent, parts[i]);
            }
            if (e.directory) continue;
            byte[] data = EncryptedZip.readEntry(zipFile, e, password);
            Uri doc = DocumentsContract.createDocument(getContentResolver(), parent,
                    "application/octet-stream", parts[parts.length - 1]);
            if (doc == null) continue;
            status("꺼내는 중: " + path);
            try (OutputStream os = getContentResolver().openOutputStream(doc)) { os.write(data); }
            done++;
            if (total > 0) setPercent(done * 100 / total);
        }
        return done;
    }

    void extractAll(Uri treeUri) {
        busy(true); status("압축 푸는 중…");
        final String pw = openPassword();
        new Thread(() -> {
            try {
                String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri treeDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, treeDocId);
                int done = extractZipToTree(zipTemp, treeUri, treeDocUri, pw);
                status("🎉 전부 풀었어요: 파일 " + done + "개");
                addHistory("압축 풀음 · " + zipName + " · 파일 " + done + "개");
                celebrate();
            } catch (Exception e) {
                status("풀기 실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void extractBatch(Uri treeUri) {
        busy(true); status("여러 ZIP 푸는 중…");
        final String pw = openPassword();
        new Thread(() -> {
            int totalDone = 0;
            try {
                String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri treeDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, treeDocId);
                for (int i = 0; i < batchZips.size(); i++) {
                    Uri u = batchZips.get(i);
                    String name = nameSize(u)[0];
                    status("푸는 중 (" + (i + 1) + "/" + batchZips.size() + "): " + name);
                    File tmp = new File(getCacheDir(), "batch.zip");
                    try (InputStream in = getContentResolver().openInputStream(u);
                         OutputStream os = new FileOutputStream(tmp)) {
                        byte[] buf = new byte[65536]; int r;
                        while ((r = in.read(buf)) > 0) os.write(buf, 0, r);
                    }
                    String folder = name.replaceFirst("\\.[^.]+$", "");
                    Uri sub = ensureDir(treeUri, treeDocUri, folder);
                    totalDone += extractZipToTree(tmp, treeUri, sub, pw);
                    setPercent((i + 1) * 100 / batchZips.size());
                }
                status("🎉 ZIP " + batchZips.size() + "개 전부 풀었어요: 파일 " + totalDone + "개");
                addHistory("여러 ZIP 풀음 · " + batchZips.size() + "개 · 파일 " + totalDone + "개");
                celebrate();
            } catch (Exception e) {
                status("일괄 풀기 실패: " + e.getMessage());
            } finally { busy(false); }
        }).start();
    }

    void extractOne(Uri out) {
        busy(true); status("꺼내는 중…");
        new Thread(() -> {
            try (OutputStream os = getContentResolver().openOutputStream(out)) {
                os.write(entryBytes(pendingEntry));
                status("🎉 꺼냈어요: " + new File(pendingEntry.name).getName());
                addHistory("파일 꺼냄 · " + pendingEntry.name);
                celebrate();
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
        }
    }
}
