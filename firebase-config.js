/**
 * Firebase 設定ファイル
 * ================================================
 * !! このファイルの値を、自分の Firebase プロジェクトの設定に書き換えてください !!
 *
 * 手順:
 * 1. https://console.firebase.google.com/ でプロジェクトを作成
 * 2. 「ウェブアプリを追加」で設定値を取得
 * 3. 下の firebaseConfig の値を書き換える
 * ================================================
 */

const firebaseConfig = {
  apiKey: "AIzaSyD8eGteZTXDzC8bz9OLXmLEw9WQFrWdX5I",
  authDomain: "meishi-app-422c1.firebaseapp.com",
  projectId: "meishi-app-422c1",
  storageBucket: "meishi-app-422c1.firebasestorage.app",
  messagingSenderId: "366728676815",
  appId: "1:366728676815:web:8b1d794f778b53c8987eba"
};

// Firebase の初期化
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// オフラインキャッシュを有効化（端末がオフラインでも直近のデータを表示）
db.enablePersistence({ synchronizeTabs: true }).catch(err => {
  if (err.code === 'failed-precondition') {
    console.warn('複数タブでのオフライン同期はサポートされません');
  } else if (err.code === 'unimplemented') {
    console.warn('このブラウザはオフラインキャッシュに対応していません');
  }
});
