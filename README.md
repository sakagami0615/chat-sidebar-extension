# chat-sidebar-extension

Webページ上にサイドバーチャットUIを表示し、FastAPIバックエンド経由でOpenAI GPTと対話できるChrome拡張機能システム

## セットアップ

### バックエンド: FastAPI

1. poetryを使用して依存インストールする。

    ```bash
    cd backend
    poetry install
    ```

2. `backend/.env.example` をコピーして `backend/.env` を作成し、必要項目を記載する。

    ```.env
    # OpenAIのAPIキーが必要
    OPENAI_API_KEY=sk-...
    PORT=8000
    ```

3. 下記コマンドで起動する。

    ```bash
    poetry run uvicorn app:app --reload --port 8000
    ```

    下記コマンドを実行し、`{"status":"ok"}` が表示されればOK。

    ```bash
    curl http://localhost:8000/health
    ```

### フロントエンド: Chrome拡張機能

1. Chromeで 拡張機能 を開く（`chrome://extensions`）
2. 右上の デベロッパーモード をオンにする
3. 「パッケージ化されていない拡張機能を読み込む」→ `frontend/` フォルダを選択する
4. ツールバーの拡張機能アイコンからピン留めする。して、ポップアップを開く
5. アイコンを左クリックして拡張オプションを開き、 API エンドポイント（例: `http://localhost:8000`）を設定する

## 使用方法

ピン止めしたアイコンをクリックするとチャット画面が開くので、AIに問い合わせしたい内容を記載し、送信するだけ！

## フォルダ構成

- `frontend/`（Chrome拡張）
  - `manifest.json`: MV3 設定
  - `src/background.js`: サービスワーカー
  - `src/content.js`: コンテンツスクリプト（右側サイドバー挿入）
  - `src/options/`: オプション（`apiBaseUrl` を保存）
  - `src/sidebar/`: サイドバー（チャットUI）
- `backend/`（FastAPI）
  - `main.py`: `POST /chat` で OpenAI API をプロキシ
  - `requirements.txt`
