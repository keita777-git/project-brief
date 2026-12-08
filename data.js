/**
 * プロジェクト質問書の「質問」と「スキル・プラグイン一覧」のデータ。
 * 質問や選択肢を変えたいときは、このファイルを書き換える（app.js は触らなくてよい）。
 *
 * 質問の種類（type）
 *   single   : 1つだけ選ぶ
 *   multi    : いくつでも選ぶ
 *   priority : 選択肢を押すたびに「必須 → できれば → 作らない → 未選択」と切り替わる
 *   text     : 1行の自由入力
 *   textarea : 複数行の自由入力
 * rec        : おすすめの選択肢（「おすすめ」の印が付く）
 * 選択式の質問には、自動で「未定（AIに提案してほしい）」と「選択肢を追加」が付く。
 */
window.BRIEF_DATA = {
  // 最初に当てはめられるひな型（選択式の定番回答だけをまとめて入れる）
  presets: [
    {
      id: "web-new",
      label: "新規Webサイト",
      desc: "公開用のサイト・LPを新しく作る",
      answers: {
        workType: ["新しく作る"],
        kind: ["Webサイト・LP"],
        device: ["スマホとPCの両方"],
        theme: ["明るい（ライト）"],
        budget: ["0円"],
        style: ["計画を見せてから作る"],
        unknown: ["作業を止めて質問する"],
        success: ["スマホで表示が崩れない", "PCで表示が崩れない", "主な機能がエラーなく動く"],
        report: ["スマホ幅とPC幅の画面写真", "確認したことの一覧", "残っている課題"]
      }
    },
    {
      id: "existing-fix",
      label: "既存プロジェクトの改修",
      desc: "今あるコードやサイトを直す・機能追加する",
      answers: {
        workType: ["既存のプロジェクトを直す・機能追加する"],
        first: ["あとで直しやすい作り"],
        style: ["計画を見せてから作る"],
        unknown: ["作業を止めて質問する"],
        checkpoint: ["ファイルを消す・大きく書き換える前", "公開・本番反映の前"],
        success: ["主な機能がエラーなく動く"],
        report: ["確認したことの一覧", "残っている課題"]
      }
    },
    {
      id: "script",
      label: "スクリプト・自動化",
      desc: "自分のPCで動かす便利ツールや自動化",
      answers: {
        workType: ["新しく作る"],
        kind: ["スクリプト・自動化"],
        who: ["自分だけ"],
        device: ["PC中心"],
        host: ["自分のPCだけ（公開しない）"],
        budget: ["0円"],
        style: ["小さく作って見せながら直す"],
        unknown: ["作業を止めて質問する"],
        success: ["主な機能がエラーなく動く", "使い方の説明（README）がある"],
        report: ["確認したことの一覧", "残っている課題"]
      }
    },
    {
      id: "research",
      label: "調査・レポート",
      desc: "情報収集や比較をして資料にまとめる",
      answers: {
        workType: ["調査・比較だけ行う"],
        kind: ["調査・レポート"],
        style: ["計画を見せてから作る"],
        unknown: ["作業を止めて質問する"],
        report: ["確認したことの一覧", "残っている課題"]
      }
    }
  ],

  // 作るものの種類（kind）ごとに、優先度が低いタブを薄表示にする定義
  optionalTabsByKind: {
    "スクリプト・自動化": ["design", "material"],
    "資料・ドキュメント": ["feature", "tech"],
    "調査・レポート": ["feature", "design", "tech", "material"],
    "動画・画像": ["feature", "tech"]
  },

  // タブ（作業を進める順）
  tabs: [
    {
      id: "overview",
      title: "概要",
      lead: "何を、何のために作るのかを決めます。",
      questions: [
        { id: "name", type: "text", title: "プロジェクト名", placeholder: "例：競艇予想まとめサイト" },
        { id: "summary", type: "text", title: "一言でいうと何を作りますか", placeholder: "例：競艇の予想を1ページで見比べられるサイト" },
        {
          id: "workType", type: "single", title: "作業の種類", rec: "新しく作る",
          options: ["新しく作る", "既存のプロジェクトを直す・機能追加する", "調査・比較だけ行う"]
        },
        {
          id: "kind", type: "single", title: "作るものの種類", rec: "Webサイト・LP",
          options: ["Webサイト・LP", "Webアプリ・ツール", "スクリプト・自動化", "スマホアプリ", "資料・ドキュメント", "調査・レポート", "動画・画像"]
        },
        {
          id: "purpose", type: "multi", title: "目的（いくつでも）",
          options: ["集客", "収益化（広告・アフィリエイト）", "情報発信", "自分用の便利ツール", "仕事の効率化", "学習・練習", "販売"]
        },
        { id: "problem", type: "textarea", title: "今困っていること・作る理由", placeholder: "例：毎朝3つのサイトを見比べていて時間がかかる" },
        { id: "existingPath", type: "text", title: "既存フォルダ・参照ファイル（改修のとき）", placeholder: "例：C:\\Users\\...\\my-app（AGENTS.md や WORKLOG.md を先に読んでほしい）" },
        { id: "constraints", type: "textarea", title: "壊してはいけない制約・守ってほしいこと", placeholder: "例：既存のURLやデータ形式は変えない、絵文字は使わない" }
      ]
    },
    {
      id: "goal",
      title: "ゴール",
      lead: "何ができたら完成かを決めます。AIはここを見て、最後に自分で確認します。",
      questions: [
        {
          id: "success", type: "multi", checklist: true, title: "完成の条件（チェックできる形で）",
          options: [
            "スマホで表示が崩れない",
            "PCで表示が崩れない",
            "主な機能がエラーなく動く",
            "ネットに公開されてURLで見られる",
            "検索エンジン向けの設定（SEO）が入っている",
            "3秒以内に表示される",
            "使い方の説明（README）がある"
          ],
          hint: "自分の言葉の条件は「選択肢を追加」で足してください。"
        },
        { id: "deadline", type: "single", title: "期限", rec: "1週間以内", options: ["今日中", "3日以内", "1週間以内", "1か月以内", "急がない"] },
        { id: "first", type: "single", title: "いちばん大事にすること", rec: "まず動くものを早く", options: ["まず動くものを早く", "品質・見た目", "費用を抑える", "あとで直しやすい作り"] },
        { id: "scale", type: "single", title: "最初の規模", rec: "最小限（1〜3ページ・機能）で始める", options: ["最小限（1〜3ページ・機能）で始める", "ある程度そろえる", "最初から完成形まで作る"] }
      ]
    },
    {
      id: "user",
      title: "使う人",
      lead: "誰が、どんな機器で使うかを決めます。",
      questions: [
        { id: "who", type: "single", title: "主に使う人", options: ["自分だけ", "家族・知人", "仕事の関係者", "一般の人（不特定多数）"] },
        { id: "device", type: "single", title: "主に使う機器", rec: "スマホとPCの両方", options: ["スマホ中心", "PC中心", "スマホとPCの両方"] },
        { id: "age", type: "multi", title: "年齢層（いくつでも）", options: ["10代", "20〜30代", "40〜50代", "60代以上", "特に決めない"] },
        { id: "skill", type: "single", title: "使う人のITの詳しさ", options: ["詳しくない（説明が必要）", "ふつう", "詳しい"] }
      ]
    },
    {
      id: "feature",
      title: "機能",
      lead: "選択肢を押すたびに「必須 → できれば → 作らない」と切り替わります。",
      questions: [
        {
          id: "features", type: "priority", title: "機能の優先順位",
          options: [
            "お問い合わせフォーム", "検索・絞り込み", "データの保存", "ログイン・会員登録", "管理画面",
            "外部データの自動取得", "ランキング・グラフ表示", "ブログ・お知らせ", "SNSシェア",
            "広告の掲載", "決済・購入", "多言語対応", "ダークモード", "通知"
          ]
        },
        { id: "flowExample", type: "textarea", title: "画面構成・入出力の具体例", placeholder: "例：トップで日付を選ぶ -> 一覧が絞り込まれる -> ボタンを押すとCSVで保存される" },
        { id: "featureMemo", type: "textarea", title: "機能について詳しく", placeholder: "例：検索は日付とレース場で絞り込めるようにしたい" }
      ]
    },
    {
      id: "design",
      title: "デザイン",
      lead: "見た目の方向性を決めます。参考サイトがあると伝わりやすくなります。",
      questions: [
        { id: "mood", type: "multi", title: "雰囲気（いくつでも）", options: ["シンプル・余白多め", "かわいい・やわらかい", "高級感", "ポップ・にぎやか", "ビジネス・信頼感", "和風", "近未来・テック"] },
        { id: "theme", type: "single", title: "明るさ", rec: "明るい（ライト）", options: ["明るい（ライト）", "暗い（ダーク）", "両方切り替え"] },
        { id: "color", type: "single", title: "メインの色", options: ["青系", "緑系", "赤・オレンジ系", "黄・クリーム系", "紫・ピンク系", "白黒・モノトーン"] },
        { id: "refUrl", type: "textarea", title: "参考にしたいサイト（URLと、どこが良いか）", placeholder: "例：https://example.com 見出しの大きさと余白が好き" },
        { id: "avoid", type: "textarea", title: "避けたいこと", placeholder: "例：派手なアニメーション、小さすぎる文字" }
      ]
    },
    {
      id: "tech",
      title: "技術・環境",
      lead: "使う技術と公開先を決めます。分からなければ「未定」で大丈夫です。",
      questions: [
        {
          id: "stack", type: "single", title: "使う技術",
          options: ["素のHTML/CSS/JavaScript", "Astro（静的サイト）", "React / Next.js", "Python（Flask/FastAPI）", "Node.js", "WordPress"]
        },
        {
          id: "host", type: "single", title: "公開先",
          options: ["自分のPCだけ（公開しない）", "エックスサーバー", "GitHub Pages", "Cloudflare Pages", "Vercel", "Netlify"]
        },
        { id: "budget", type: "single", title: "毎月の費用の上限", rec: "0円", options: ["0円", "1,000円まで", "3,000円まで", "1万円まで"] },
        { id: "domain", type: "single", title: "ドメイン（URL）", options: ["取得済みのものを使う", "新しく取る", "無料のURLでよい", "不要"] },
        { id: "apis", type: "textarea", title: "使う外部サービス・API", placeholder: "例：Google アナリティクス、楽天API。キーの値はここに書かない" }
      ]
    },
    {
      id: "material",
      title: "素材",
      lead: "手元にある素材と、AIに作ってほしいものを分けます。",
      questions: [
        { id: "have", type: "multi", title: "用意済みのもの", options: ["文章・原稿", "写真・画像", "ロゴ", "データ（CSV・Excelなど）", "まだ何もない"] },
        { id: "make", type: "multi", title: "AIに作ってほしいもの", options: ["文章・原稿", "アイコン（SVG）", "仮の画像", "サンプルデータ", "ロゴ案"] },
        { id: "materialPlace", type: "text", title: "素材の置き場所", placeholder: "例：C:\\Users\\...\\Desktop\\素材" }
      ]
    },
    {
      id: "process",
      title: "進め方",
      lead: "どこで確認してほしいか、AIに任せてよいことを決めます。",
      questions: [
        {
          id: "style", type: "single", title: "作業のスタイル", rec: "計画を見せてから作る",
          options: ["計画を見せてから作る", "小さく作って見せながら直す", "最後まで一気に作る"]
        },
        {
          id: "unknown", type: "single", title: "分からないことがあったとき", rec: "作業を止めて質問する",
          options: ["作業を止めて質問する", "おすすめ案で進めて、あとで報告する"]
        },
        {
          id: "checkpoint", type: "multi", title: "必ず確認してほしいタイミング",
          options: ["技術を決めたとき", "デザイン案ができたとき", "機能が1つできるごと", "公開・本番反映の前", "ファイルを消す・大きく書き換える前"]
        },
        {
          id: "free", type: "multi", title: "AIが自分で決めてよいこと",
          options: ["フォルダ・ファイルの構成", "細かい文言", "色の細かい調整", "使うライブラリ", "Gitのコミット"]
        },
        {
          id: "report", type: "multi", title: "完了時に出してほしいもの",
          options: ["スマホ幅とPC幅の画面写真", "確認したことの一覧", "残っている課題", "作業レポート（work-report）", "使い方の説明"]
        }
      ]
    },
    {
      id: "skills",
      title: "スキル",
      lead: "このプロジェクトで使ってほしいスキル・プラグインを選びます。下の欄から追加・削除もできます。",
      questions: []
    },
    {
      id: "other",
      title: "その他",
      lead: "決めきれていないこと、AIに相談したいことを書きます。",
      questions: [
        { id: "consult", type: "textarea", title: "未定・相談したいこと", placeholder: "例：無料で公開できる方法を3つ比べてほしい" },
        { id: "notes", type: "textarea", title: "その他の要望", placeholder: "" }
      ]
    }
  ],

  /**
   * スキル・プラグインの初期一覧（2026-12-07 時点でこのPCに入っているもの）。
   * name は呼び出すときの名前（/ のあとに書く名前）。
   */
  skillGroups: [
    {
      group: "進め方（考える・計画する）",
      items: [
        { name: "superpowers:brainstorming", desc: "作る前に質問しながら、やりたいことと設計を固める" },
        { name: "superpowers:writing-plans", desc: "作業を細かい手順の計画書にする" },
        { name: "superpowers:executing-plans", desc: "計画書に沿って順番に実装する" },
        { name: "superpowers:subagent-driven-development", desc: "計画の作業を補助AIに分けて進める" },
        { name: "superpowers:dispatching-parallel-agents", desc: "独立した作業を同時に進める" },
        { name: "superpowers:using-git-worktrees", desc: "別の作業場所（ワークツリー）を作って安全に作業する" },
        { name: "superpowers:finishing-a-development-branch", desc: "作業の終わりに、まとめ方（統合・PR）を決める" }
      ]
    },
    {
      group: "品質（テスト・確認）",
      items: [
        { name: "superpowers:test-driven-development", desc: "先にテストを書いてから実装する" },
        { name: "superpowers:systematic-debugging", desc: "不具合の原因を順序立てて調べる" },
        { name: "superpowers:verification-before-completion", desc: "完了と言う前に、実際に動かして確かめる" },
        { name: "superpowers:requesting-code-review", desc: "できたコードを見直してもらう" },
        { name: "code-review", desc: "変更内容の不具合を点検する" },
        { name: "simplify", desc: "コードを整理して分かりやすくする" },
        { name: "security-review", desc: "セキュリティ上の問題を点検する" }
      ]
    },
    {
      group: "Web制作",
      items: [
        { name: "new-website", desc: "新しいサイトを、ゴール確認から検証まで決まった流れで作る" },
        { name: "pre-release-check", desc: "公開前の総点検（スマホ表示・SEO・速度・秘密情報）" },
        { name: "run", desc: "作ったアプリを起動して、実際に動くか確かめる" },
        { name: "dataviz", desc: "グラフ・ダッシュボードを見やすく作る" },
        { name: "anthropic-skills:built-in-browser", desc: "内蔵ブラウザで表示を確認する" },
        { name: "anthropic-skills:chrome-browser", desc: "自分の Chrome を操作して確認する" }
      ]
    },
    {
      group: "調査",
      items: [
        { name: "anthropic-skills:deep-research", desc: "複数の情報源を調べてレポートにまとめる" },
        { name: "imozuru:imozuru", desc: "知らない分野を芋づる式に調べ、原文を集める" },
        { name: "sns-checker", desc: "SNS投稿やサイトが本物か、自分にもできるかを判定する" },
        { name: "watch:watch", desc: "動画を見て内容を答える" }
      ]
    },
    {
      group: "資料・ファイル",
      items: [
        { name: "anthropic-skills:docs", desc: "共有・コメントできるドキュメントを作る" },
        { name: "anthropic-skills:docx", desc: "Word ファイルを作る・直す" },
        { name: "anthropic-skills:xlsx", desc: "Excel ファイルを作る・直す" },
        { name: "anthropic-skills:pptx", desc: "PowerPoint ファイルを作る・直す" },
        { name: "anthropic-skills:pdf", desc: "PDF を読む・作る・結合する" },
        { name: "anthropic-skills:google-workspace", desc: "Google ドキュメント・スプレッドシートを作る・直す" }
      ]
    },
    {
      group: "記録・自動化",
      items: [
        { name: "work-report", desc: "作業内容と検証結果をレポートにまとめる" },
        { name: "schedule", desc: "決まった時間にAIの作業を自動で動かす" },
        { name: "loop", desc: "同じ作業を一定の間隔でくり返す" }
      ]
    },
    {
      group: "AI・スキル開発",
      items: [
        { name: "claude-api", desc: "Claude API を使ったアプリを作る" },
        { name: "anthropic-skills:skill-creator", desc: "新しいスキルを作る・改善する" },
        { name: "find-skills", desc: "目的に合うスキルを探して入れる" },
        { name: "plugin-authoring", desc: "Claude の画面や動きを変えるプラグインを作る" }
      ]
    },
    {
      group: "動画・表現",
      items: [
        { name: "lemo-opuscar:lemo-opuscar", desc: "決まった画風のショート動画をコードで作る" }
      ]
    }
  ]
};
