// Cloudflare Pages Functions
// ページごとに、ブラウザのタブのタイトルや、URLをシェアしたときの表示(タイトル・説明・サムネイル画像)を書き換えます。
// 命式サイトは、ブラウザの中で画面を組み立てるため、SNSやLINEには index.html の内容しか見えません。
// そこで、サーバー側でページごとの情報を差し込んでいます。
//
// ※このファイルは、プロジェクトの一番外側にある functions フォルダに置きます(src の中ではありません)。
// ※手元の npm run dev では動きません。Cloudflareに反映したあとで動きます。

const SITE = "FURUKANA Garden";

// サムネイル画像(public フォルダに置いたファイル)。ページごとに変えたいときは、下の image に書きます。
const DEFAULT_IMAGE = "/ogp.png";

// URLの末尾 → 漢字と読み
const KAN = {
  kinoe: ["甲", "きのえ"],
  kinoto: ["乙", "きのと"],
  hinoe: ["丙", "ひのえ"],
  hinoto: ["丁", "ひのと"],
  tsuchinoe: ["戊", "つちのえ"],
  tsuchinoto: ["己", "つちのと"],
  kanoe: ["庚", "かのえ"],
  kanoto: ["辛", "かのと"],
  mizunoe: ["壬", "みずのえ"],
  mizunoto: ["癸", "みずのと"],
};

// ページごとのタイトルと説明
//   image を書くと、そのページだけ別のサムネイル画像になります(例: image: "/ogp-session.png")
function metaFor(pathname) {
  const p = pathname.replace(/\/+$/, "") || "/";

  if (p === "/") {
    return {
      title: `命式鑑定｜${SITE}`,
      description: "生年月日を入力すると、四柱推命の命式と、あなたの本質を表す星が分かります。",
    };
  }
  if (p === "/type-check") {
    return {
      title: `四柱推命タイプ診断｜${SITE}`,
      description: "命式を出して、自分の本質を表す星を調べる、四柱推命のタイプ診断です。10タイプの解説を読めます。",
    };
  }
  if (p === "/session") {
    return {
      title: `自己分析セッション｜${SITE}`,
      description: "四柱推命を使って、あなたの本質・資質・才能・エネルギーの出し方を解説し、自己理解を深めるセッションです。",
    };
  }
  const m = p.match(/^\/type-check\/([a-z]+)$/);
  if (m && KAN[m[1]]) {
    const [kan, yomi] = KAN[m[1]];
    return {
      title: `${kan}（${yomi}）タイプの解説｜四柱推命タイプ診断`,
      description: `四柱推命の「${kan}（${yomi}）」タイプの特徴や、ワンポイントアドバイス、相性の良いタイプを解説します。`,
    };
  }
  return null; // 上のどれでもないページは、そのまま
}

export async function onRequest(context) {
  const response = await context.next();

  // HTMLのページだけを対象にする(画像やスクリプトは、そのまま返す)
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) return response;

  const url = new URL(context.request.url);
  const meta = metaFor(url.pathname);
  if (!meta) return response;

  const image = new URL(meta.image || DEFAULT_IMAGE, url.origin).href;
  const pageUrl = url.origin + url.pathname;

  const setContent = (value) => ({
    element(el) {
      el.setAttribute("content", value);
    },
  });

  return new HTMLRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', setContent(meta.description))
    .on('meta[property="og:title"]', setContent(meta.title))
    .on('meta[property="og:description"]', setContent(meta.description))
    .on('meta[property="og:image"]', setContent(image))
    .on('meta[property="og:url"]', setContent(pageUrl))
    .on('meta[name="twitter:title"]', setContent(meta.title))
    .on('meta[name="twitter:description"]', setContent(meta.description))
    .on('meta[name="twitter:image"]', setContent(image))
    .transform(response);
}
