package fr.basket91.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Widget d'écran d'accueil : prochain match et dernier résultat des équipes favorites. */
public class MatchWidget extends AppWidgetProvider {

    static final String PREFS = "widget";

    static boolean hasWidgets(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        return m != null && m.getAppWidgetIds(new ComponentName(ctx, MatchWidget.class)).length > 0;
    }

    /** Données envoyées par l'appli (JSON : title, next, nextSub, last, lastSub, empty). */
    static void save(Context ctx, String json) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putString("data", json).putLong("t", System.currentTimeMillis()).apply();
        refresh(ctx);
    }

    /** Données calculées en arrière-plan par la tâche de vérification. */
    static void saveFromHits(Context ctx, JSONObject next, Date nextD, JSONObject last, Date lastD) {
        try {
            SimpleDateFormat day = new SimpleDateFormat("EEE d MMM · HH'h'mm", Locale.FRANCE);
            JSONObject o = new JSONObject();
            o.put("title", "91 · Mes équipes");
            if (next != null) {
                o.put("next", next.optString("nomEquipe1") + " – " + next.optString("nomEquipe2"));
                JSONObject salle = next.optJSONObject("salle");
                o.put("nextSub", day.format(nextD) + (salle != null && salle.optString("libelle").length() > 0 ? " · " + salle.optString("libelle") : ""));
            }
            if (last != null) {
                o.put("last", last.optString("nomEquipe1") + " " + last.optString("resultatEquipe1") + " - "
                        + last.optString("resultatEquipe2") + " " + last.optString("nomEquipe2"));
                o.put("lastSub", new SimpleDateFormat("EEEE d MMMM", Locale.FRANCE).format(lastD));
            }
            if (next == null && last == null) o.put("empty", "Aucun match de tes équipes cette semaine");
            save(ctx, o.toString());
        } catch (Exception ignored) { }
    }

    static void refresh(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, MatchWidget.class));
        for (int id : ids) m.updateAppWidget(id, build(ctx));
    }

    static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_match);
        JSONObject o;
        try { o = new JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("data", "{}")); }
        catch (Exception e) { o = new JSONObject(); }
        boolean none = !o.has("next") && !o.has("last");
        v.setTextViewText(R.id.w_title, o.optString("title", "91 · Mes équipes"));
        v.setTextViewText(R.id.w_next, o.optString("next", ""));
        v.setTextViewText(R.id.w_next_sub, o.optString("nextSub", ""));
        v.setTextViewText(R.id.w_last, o.optString("last", ""));
        v.setTextViewText(R.id.w_last_sub, o.optString("lastSub", ""));
        v.setTextViewText(R.id.w_empty, none ? o.optString("empty", "Ajoute des équipes favorites dans l'appli ★") : "");
        int vis = android.view.View.VISIBLE, gone = android.view.View.GONE;
        v.setViewVisibility(R.id.w_next_block, o.has("next") ? vis : gone);
        v.setViewVisibility(R.id.w_last_block, o.has("last") ? vis : gone);
        v.setViewVisibility(R.id.w_empty, none ? vis : gone);
        long t = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong("t", 0);
        v.setTextViewText(R.id.w_updated, t > 0 ? "Mis à jour à " + new SimpleDateFormat("HH:mm", Locale.FRANCE).format(new Date(t)) : "");
        Intent open = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(ctx, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, build(ctx));
        NotifJob.schedule(ctx);   // relance la tâche de mise à jour en arrière-plan
    }

    @Override
    public void onEnabled(Context ctx) { NotifJob.schedule(ctx); }
}
