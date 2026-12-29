// Embed URLs for trainee lesson materials (same rules as the trainee learning page).

const isSharePoint = (url) => /sharepoint\.com\/|1drv\.ms\//i.test(url) || /my\.sharepoint\.com/i.test(url);

const buildSharePointWopiEmbed = (rawUrl) => {
  try {
    if (/WopiFrame\.aspx/i.test(rawUrl) && /action=embedview/i.test(rawUrl)) return rawUrl;
    const u = new URL(rawUrl);
    return `${u.protocol}//${u.host}/_layouts/15/WopiFrame.aspx?sourcedoc=${encodeURIComponent(rawUrl)}&action=embedview`;
  } catch {
    return rawUrl;
  }
};

const buildOfficeOnlineEmbed = (rawUrl) =>
  `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(rawUrl)}`;

const drivePreview = (url) => {
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? `https://drive.google.com/file/d/${match[1]}/preview` : null;
};

export const getEmbedUrl = (url) => {
  if (!url) return "";
  if (url.includes("youtube.com/watch?v=")) return url.replace("watch?v=", "embed/").split("&")[0];
  if (url.includes("youtu.be/")) return `https://www.youtube.com/embed/${url.split("youtu.be/")[1].split("?")[0]}`;
  if (url.includes("drive.google.com/file/d/")) return drivePreview(url) || url;
  if (isSharePoint(url)) {
    const wopi = buildSharePointWopiEmbed(url);
    return wopi.includes("WopiFrame.aspx") ? wopi : buildOfficeOnlineEmbed(url);
  }
  return url;
};

export const getPdfEmbedUrl = (url) => {
  if (!url) return "";
  if (url.includes("drive.google.com/file/d/")) return drivePreview(url) || url;
  if (url.endsWith(".pdf") || url.includes("pdf")) return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;
  return url;
};
