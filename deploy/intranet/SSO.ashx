<%@ WebHandler Language="C#" Class="SSO" %>
using System;
using System.Text;
using System.Web;
using System.Web.SessionState;
using System.Security.Cryptography;

// Single sign-on hand-over to the Digital Health request system (http://10.0.120.17/dh-sbh/).
// If the visitor is signed in to the intranet (Session["UserID"], set by Login.aspx), redirect to the request system
// with a short-lived token "EMPID.UNIXTIME.HMAC" signed with the shared secret. If not signed in, redirect without a token.
// ?ping=1 only answers "sso-ok" so the request system can tell this handler is installed and reachable.
// The secret must equal INTRANET_SSO_SECRET in /opt/dh-tasks/.env on the request-system server.
public class SSO : IHttpHandler, IReadOnlySessionState
{
    const string Secret = "__SSO_SECRET__";
    const string Callback = "http://10.0.120.17/dh-sbh/sso/callback";
    const string AllowedOrigin = "http://10.0.120.17";

    public bool IsReusable { get { return false; } }

    public void ProcessRequest(HttpContext c)
    {
        c.Response.Cache.SetCacheability(HttpCacheability.NoCache);
        c.Response.Cache.SetNoStore();

        if (c.Request.QueryString["ping"] != null)
        {
            c.Response.AddHeader("Access-Control-Allow-Origin", AllowedOrigin);
            c.Response.ContentType = "text/plain";
            c.Response.Write("sso-ok");
            return;
        }

        string next = c.Request.QueryString["next"];
        if (next != "/request" && next != "/track") next = "/login";

        string uid = "";
        if (c.Session != null && c.Session["UserID"] != null) uid = c.Session["UserID"].ToString().Trim();

        string token = "";
        if (uid.Length > 0 && uid.Length <= 20)
        {
            long ts = (long)(DateTime.UtcNow - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalSeconds;
            string msg = uid + "." + ts.ToString();
            using (HMACSHA256 h = new HMACSHA256(Encoding.UTF8.GetBytes(Secret)))
            {
                byte[] hash = h.ComputeHash(Encoding.UTF8.GetBytes(msg));
                StringBuilder sb = new StringBuilder();
                foreach (byte b in hash) sb.Append(b.ToString("x2"));
                token = msg + "." + sb.ToString();
            }
        }

        c.Response.Redirect(Callback + "?t=" + HttpUtility.UrlEncode(token) + "&next=" + HttpUtility.UrlEncode(next), false);
    }
}
