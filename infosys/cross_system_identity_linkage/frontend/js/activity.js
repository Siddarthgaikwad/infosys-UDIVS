// frontend/js/activity.js
const API_ACTIVITY = "http://localhost:5000/api/activity/all";
const token = localStorage.getItem("token");

const EVENT_META = {
  ACCOUNT_CREATED:           { icon: "fa-user-plus",        color: "var(--accent-blue)",   label: "Account Created"             },
  USER_LOGIN:                { icon: "fa-right-to-bracket",  color: "var(--accent-teal)",   label: "Login"                       },
  IDENTITY_LINKED:           { icon: "fa-link",              color: "var(--accent-green)",  label: "Identity Linked"             },
  IDENTITY_UNLINKED:         { icon: "fa-unlink",            color: "var(--accent-red)",    label: "Identity Unlinked / Revoked" },
  IDENTITY_VERIFIED:         { icon: "fa-circle-check",      color: "var(--accent-purple)", label: "Identity Verified"           },
  CONSENT_REQUEST_RECEIVED:  { icon: "fa-building",          color: "var(--accent-amber)",  label: "Consent Request Received"    },
  CONSENT_GRANTED:           { icon: "fa-handshake",         color: "var(--accent-green)",  label: "Consent Granted"             },
  CONSENT_DENIED:            { icon: "fa-hand",              color: "var(--accent-red)",    label: "Consent Denied"              }
};

function buildTimelineItem(log) {
  const meta = EVENT_META[log.eventType] || { icon: "fa-circle-dot", color: "var(--text-muted)", label: log.eventType };
  const timeStr = new Date(log.createdAt).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });

  // Build detail line from details object
  let detailStr = "";
  const d = log.details || {};
  if (d.identityType)     detailStr = `Type: ${d.identityType}`;
  if (d.organizationName) detailStr = `Org: ${d.organizationName}`;
  if (d.requestedFields)  detailStr += ` · Fields: ${(d.requestedFields || []).join(", ")}`;
  if (d.trustScore !== undefined) detailStr = `Trust Score: ${d.trustScore}% · ${d.confidence || ""}`;
  if (d.result)           detailStr += ` · Result: ${d.result}`;
  if (d.verifiedBy)       detailStr += ` · ${d.verifiedBy}`;

  return `
    <div class="timeline-item">
      <div class="timeline-dot" style="background:${meta.color}15; color:${meta.color};">
        <i class="fa-solid ${meta.icon}"></i>
      </div>
      <div style="flex:1;">
        <div style="font-weight:700; font-size:14px; color:var(--text-primary);">${meta.label}</div>
        ${detailStr ? `<div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${detailStr}</div>` : ""}
        <div style="font-size:11px; color:var(--text-muted); margin-top:4px;">
          <i class="fa-regular fa-clock me-1"></i>${timeStr}
        </div>
      </div>
    </div>
  `;
}

async function loadActivity() {
  if (!token) { window.location.href = "login.html"; return; }

  try {
    const res = await fetch(API_ACTIVITY, {
      headers: { Authorization: `Bearer ${token}` }
    });

    const { myActivity = [], verifiedByOthers = [] } = await res.json();

    document.getElementById("activityLoading").style.display = "none";
    document.getElementById("activityContent").style.display = "";

    const myList = document.getElementById("myActivityList");
    const byList = document.getElementById("verifiedByList");

    if (myActivity.length === 0) {
      myList.innerHTML = `<div style="color:var(--text-muted); text-align:center; padding:20px; font-size:14px;">No activity yet.</div>`;
    } else {
      myList.innerHTML = myActivity.map(buildTimelineItem).join("");
    }

    if (verifiedByOthers.length === 0) {
      byList.innerHTML = `<div style="color:var(--text-muted); font-size:13px; padding:16px 0;">No verification events from others yet.</div>`;
    } else {
      byList.innerHTML = verifiedByOthers.map(buildTimelineItem).join("");
    }

  } catch (err) {
    document.getElementById("activityLoading").innerHTML = `
      <div style="color:var(--accent-red);">Could not load activity. Is the server running?</div>
    `;
  }
}

loadActivity();
