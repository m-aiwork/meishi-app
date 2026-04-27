# Firebase セットアップガイド

このアプリを動かすために、Firebase プロジェクトの作成と設定が必要です。
すべて無料枠（Spark プラン）で利用できます。

---

## ステップ 1: Firebase プロジェクトを作成

1. https://console.firebase.google.com/ にアクセス
2. 「プロジェクトを追加」をクリック
3. プロジェクト名を入力（例: `meishi-team-app`）
4. Google アナリティクスは「無効」でOK
5. 「プロジェクトを作成」をクリック

## ステップ 2: ウェブアプリを追加

1. プロジェクトの概要ページで「</>」（ウェブ）アイコンをクリック
2. アプリのニックネームを入力（例: `名刺管理アプリ`）
3. 「Firebase Hosting も設定する」にチェック（任意）
4. 「アプリを登録」をクリック
5. 表示される `firebaseConfig` の値をコピー

## ステップ 3: firebase-config.js を編集

`firebase-config.js` を開き、`YOUR_...` の部分をステップ2でコピーした値に置き換えます。

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",              // ← 自分の値に置き換え
  authDomain: "meishi-team-app.firebaseapp.com",
  projectId: "meishi-team-app",
  storageBucket: "meishi-team-app.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

## ステップ 4: Google 認証を有効化

1. Firebase コンソール → 左メニュー「構築」→「Authentication」
2. 「始める」をクリック
3. 「ログイン方法」タブ → 「Google」をクリック
4. 「有効にする」をオンにし、サポートメールを選択
5. 「保存」をクリック

## ステップ 5: Firestore データベースを作成

1. Firebase コンソール → 左メニュー「構築」→「Firestore Database」
2. 「データベースを作成」をクリック
3. ロケーションを選択（`asia-northeast1` = 東京 がおすすめ）
4. 「テストモードで開始」を選択 → 「作成」

### セキュリティルールの設定

テストモード期限が切れる前に、本番用ルールを設定します。

1. Firestore → 「ルール」タブ
2. `firestore.rules` ファイルの内容をコピーして貼り付け
3. 「公開」をクリック

## ステップ 6: Firestore インデックスの作成

名刺一覧の並び替えに必要なインデックスを作成します。

1. Firestore → 「インデックス」タブ → 「複合インデックス」
2. 「インデックスを作成」をクリック
3. 以下を入力:
   - コレクション ID: `cards`
   - フィールド: `createdAt` (降順)
4. 「作成」をクリック

※ インデックスが未作成の場合、ブラウザのコンソールにエラーとリンクが表示されます。そのリンクをクリックするだけでも作成できます。

## ステップ 7: アプリを開く

- **ローカルで確認**: `index.html` をブラウザで直接開く（ファイルからでもOK）
- **Firebase Hosting にデプロイ**: 以下の手順

### Firebase Hosting にデプロイする場合

```bash
# Firebase CLI をインストール（未インストールの場合）
npm install -g firebase-tools

# ログイン
firebase login

# new_meishiapp フォルダで初期化
cd new_meishiapp
firebase init hosting
# → 公開ディレクトリ: . （カレント）
# → シングルページアプリ: No
# → index.html を上書き: No

# デプロイ
firebase deploy --only hosting
```

デプロイ後、`https://your-project.web.app` でアクセスできます。

---

## 使い方

### 最初の人（チーム作成者）
1. Googleでログイン
2. チーム名を入力して「作成」
3. 表示される **チームコード（6文字）** をメンバーに共有

### メンバー（参加者）
1. Googleでログイン
2. 共有された **チームコード** を入力して「参加」
3. 同じ名刺データが共有されます

---

## Googleスプレッドシート連携

名刺追加時にスプレッドシートにも転記したい場合:

1. Googleスプレッドシートで新規シートを作成
2. 「拡張機能」→「Apps Script」で以下をデプロイ:

```javascript
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    sheet.appendRow([
      data.name || '',
      data.company || '',
      data.department || '',
      data.title || '',
      data.email || '',
      data.address || '',
      data.telCompany || '',
      data.mobile || '',
      data.exchangeDate || '',
      data.genre || '',
      data.where || '',
      data.notes || ''
    ]);
    return ContentService.createTextOutput(
      JSON.stringify({ success: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
```

3. 「デプロイ」→「新しいデプロイ」→「ウェブアプリ」
4. 実行ユーザー: 自分、アクセス: 全員
5. デプロイ後のURLをアプリの「設定」に貼り付けて保存
