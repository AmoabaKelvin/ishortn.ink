"""Charts for the short link lifespan study. Usage: python3 make_charts.py <fonts dir> <output dir>
All inputs are aggregates (no per-link or per-account data)."""
import sys, os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from matplotlib.patches import FancyBboxPatch

FONTS, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
for f in ("GoogleSans-Regular.ttf", "GoogleSans-SemiBold.ttf", "GoogleSans-Bold.ttf"):
    fm.fontManager.addfont(os.path.join(FONTS, f))
plt.rcParams.update({"font.family": "Google Sans", "font.size": 11})
INK, MUTED, GRID, BG, SOFT = "#0e0e11", "#71717a", "#e4e4e7", "#fcfcfc", "#b4b4bb"

# Cumulative share of first-180-day clicks reached by the end of each day (day 1 = creation day, UTC).
CUM180 = [0.164, 0.267, 0.324, 0.363, 0.388, 0.422, 0.438, 0.452, 0.467, 0.481, 0.493, 0.507, 0.52, 0.53, 0.54, 0.55, 0.558, 0.565, 0.573, 0.581, 0.587, 0.594, 0.602, 0.609, 0.617, 0.623, 0.628, 0.637, 0.642, 0.648, 0.656, 0.662, 0.666, 0.669, 0.672, 0.675, 0.678, 0.683, 0.687, 0.69, 0.693, 0.697, 0.701, 0.705, 0.708, 0.711, 0.713, 0.717, 0.72, 0.723, 0.726, 0.73, 0.733, 0.737, 0.74, 0.743, 0.746, 0.749, 0.752, 0.755, 0.757, 0.761, 0.763, 0.765, 0.768, 0.771, 0.774, 0.777, 0.779, 0.781, 0.782, 0.785, 0.787, 0.789, 0.79, 0.792, 0.794, 0.796, 0.799, 0.801, 0.804, 0.807, 0.809, 0.811, 0.812, 0.815, 0.817, 0.819, 0.821, 0.823, 0.825, 0.826, 0.828, 0.829, 0.83, 0.833, 0.836, 0.838, 0.84, 0.843, 0.846, 0.848, 0.85, 0.853, 0.855, 0.857, 0.859, 0.861, 0.862, 0.864, 0.865, 0.867, 0.868, 0.869, 0.871, 0.873, 0.876, 0.877, 0.879, 0.881, 0.883, 0.885, 0.888, 0.89, 0.893, 0.896, 0.898, 0.899, 0.901, 0.903, 0.907, 0.909, 0.911, 0.912, 0.914, 0.915, 0.917, 0.919, 0.92, 0.922, 0.925, 0.927, 0.929, 0.932, 0.933, 0.935, 0.937, 0.938, 0.941, 0.943, 0.946, 0.949, 0.95, 0.953, 0.955, 0.957, 0.96, 0.962, 0.963, 0.964, 0.966, 0.967, 0.969, 0.97, 0.971, 0.977, 0.98, 0.982, 0.984, 0.986, 0.987, 0.989, 0.99, 0.992, 0.993, 0.995, 0.996, 0.998, 0.999, 1.0]
# Links (60-day cohort) by the day they reached half of their first-60-day clicks.
HALF60 = [("Same day", 92), ("Next day", 35), ("Days 2-7", 94), ("Days 8-30", 131), ("Days 31-59", 16)]
# 30-day sample: recorded clicks by how they look.
V30 = [("Looked human", 36123), ("From cloud data-centre towns", 8241), ("No identifiable browser or device", 7017),
       ("Bursts of 30+ a minute on one link", 1188), ("Developer testing (localhost)", 1108)]
V30_TOTAL = 53677
# Share of human-looking clicks on a phone or tablet, by where the click came from.
MOBILE = [("Inside a social app", 3649, 3668), ("No referrer (direct, email, chat)", 6812, 16860),
          ("Another website", 5482, 15595), ("All human-looking clicks", 15943, 36123)]
SOURCE_CUM = "Source: iShortn, November 2026 analysis of 59,866 clicks on 287 short links created 6 Feb-31 May 2026."
SOURCE_HALF = "Source: iShortn, November 2026 analysis of 72,334 clicks on 368 short links created 6 Feb-29 Sep 2026."
SOURCE_V30 = "Source: iShortn, November 2026 analysis of 53,677 recorded clicks, 30 Oct-28 Nov 2026."

def frame(title, subtitle):
    fig, ax = plt.subplots(figsize=(8, 4.5), dpi=200)
    fig.patch.set_facecolor(BG); ax.set_facecolor(BG)
    fig.subplots_adjust(left=0.08, right=0.95, top=0.80, bottom=0.17)
    fig.text(0.08, 0.92, title, fontsize=16, fontweight="bold", color=INK)
    fig.text(0.08, 0.86, subtitle, fontsize=10.5, color=MUTED)
    for s in ("top", "right", "left"): ax.spines[s].set_visible(False)
    ax.spines["bottom"].set_color(GRID)
    ax.tick_params(colors=MUTED, length=0, labelsize=9.5)
    return fig, ax

def foot(fig, text):
    fig.text(0.08, 0.04, text, fontsize=8.5, color=MUTED)
    fig.text(0.95, 0.04, "ishortn.ink", fontsize=8.5, color=INK, ha="right", fontweight="bold")

def save(fig, name):
    fig.savefig(os.path.join(OUT, name), facecolor=BG)
    plt.close(fig)

def rbar(ax, x, y, w, h, color, horizontal=False):
    ax.add_patch(plt.Rectangle((x, y), w, h, facecolor=color, linewidth=0))

# 1. Cumulative curve
fig, ax = frame("Short links keep collecting clicks for months",
                "Share of a link's first-six-month clicks reached by each day after it was created")
days = list(range(1, 181))
ax.plot(days, [c * 100 for c in CUM180], color=INK, linewidth=2, solid_capstyle="round", solid_joinstyle="round")
ax.set_xlim(0, 182); ax.set_ylim(0, 105)
ax.set_yticks([0, 25, 50, 75, 100]); ax.set_yticklabels(["0%", "25%", "50%", "75%", "100%"])
ax.set_xticks([1, 30, 60, 90, 120, 150, 180]); ax.set_xticklabels(["Day 1", "30", "60", "90", "120", "150", "180"])
ax.grid(axis="y", color=GRID, linewidth=0.8); ax.set_axisbelow(True)
for d, label, dy in ((1, "16% on the day it's made", 6), (7, "44% after a week", -12), (30, "65% after a month", -10), (60, "75% after two months", -10), (120, "88% after four months", -10)):
    y = CUM180[d - 1] * 100
    ax.plot([d], [y], marker="o", markersize=6, color=INK, markeredgecolor=BG, markeredgewidth=2, zorder=3)
    ax.annotate(label, (d, y), xytext=(8, dy), textcoords="offset points", fontsize=9.5, color=INK, va="center")
foot(fig, SOURCE_CUM)
save(fig, "chart-1-cumulative-clicks.png")

# 2. Day each link reached half its clicks
fig, ax = frame("When does a short link get half of its clicks?",
                "Links by the day they reached half of their first-60-day clicks (median: day 4)")
n = sum(v for _, v in HALF60)
for i, (lab, v) in enumerate(HALF60):
    rbar(ax, i - 0.18, 0, 0.36, v / n * 100, INK)
    ax.text(i, v / n * 100 + 1.2, f"{round(v / n * 100)}%", ha="center", fontsize=10.5, color=INK, fontweight="bold")
ax.set_xlim(-0.6, len(HALF60) - 0.4); ax.set_ylim(0, 42)
ax.set_xticks(range(len(HALF60))); ax.set_xticklabels([l for l, _ in HALF60])
ax.set_yticks([]);
foot(fig, SOURCE_HALF)
save(fig, "chart-2-time-to-half.png")

# 3. How recorded clicks look
fig, ax = frame("About 3 in 10 recorded clicks didn't look like people",
                "Clicks that got past the bot filter at the redirect, by what they looked like")
labs = [l for l, _ in V30][::-1]; vals = [v / V30_TOTAL * 100 for _, v in V30][::-1]
for i, v in enumerate(vals):
    color = INK if labs[i] == "Looked human" else SOFT
    rbar(ax, 0, i - 0.17, v, 0.34, color, horizontal=True)
    ax.text(v + 1, i, f"{v:.0f}%" if v >= 3 else f"{v:.1f}%", va="center", fontsize=10.5, color=INK, fontweight="bold")
ax.set_yticks(range(len(labs))); ax.set_yticklabels(labs, fontsize=10, color=INK)
ax.set_xlim(0, 80); ax.set_xticks([]); ax.set_ylim(-0.6, len(labs) - 0.4)
ax.spines["bottom"].set_visible(False)
fig.subplots_adjust(left=0.36)
foot(fig, SOURCE_V30)
save(fig, "chart-3-automated-clicks.png")

# 4. Mobile share by source
fig, ax = frame("Where a link is shared decides the device",
                "Share of human-looking clicks made on a phone or tablet, by where the click came from")
labs = [l for l, _, _ in MOBILE][::-1]; vals = [m / t * 100 for _, m, t in MOBILE][::-1]
for i, v in enumerate(vals):
    rbar(ax, 0, i - 0.17, v, 0.34, INK if i else SOFT, horizontal=True)
    ax.text(v + 1, i, ">99%" if v > 99 else f"{v:.0f}%", va="center", fontsize=10.5, color=INK, fontweight="bold")
ax.set_yticks(range(len(labs))); ax.set_yticklabels(labs, fontsize=10, color=INK)
ax.set_xlim(0, 112); ax.set_xticks([]); ax.set_ylim(-0.6, len(labs) - 0.4)
ax.spines["bottom"].set_visible(False)
fig.subplots_adjust(left=0.36)
foot(fig, SOURCE_V30)
save(fig, "chart-4-mobile-by-source.png")
print("ok")
