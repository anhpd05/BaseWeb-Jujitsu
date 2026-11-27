import { SITE_SUMMARY, publicPageList } from "@/lib/seo";

// Sinh /llms.txt (llmstxt.org) từ PUBLIC_PAGES nên luôn khớp sitemap. noindex: file này chỉ để AI đọc, không đưa vào kết quả tìm kiếm.
export function GET() {
  const body = [
    "# ViMMA",
    "",
    `> ${SITE_SUMMARY}`,
    "",
    "ViMMA là hệ thống thi đấu Jujitsu. Dữ liệu ở các trang công khai bên dưới được cập nhật trực tiếp trong lúc giải diễn ra và hiển thị ở trình duyệt, nên không có bản văn bản dài đi kèm.",
    "",
    "## Trang công khai",
    "",
    ...publicPageList().map(({ url, title, note }) => `- [${title}](${url}): ${note}`),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
