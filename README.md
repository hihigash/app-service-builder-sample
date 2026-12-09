# App Service Builder × Python：見積書デモ

見積書を作成しながら、[Azure App Service Builder](https://builder.appservice.azure.com/docs/) に Python アプリを公開する流れを体験できるデモです。お客様名や明細を入力すると、Python の API が金額を計算し、ブラウザーで印刷・PDF 保存できます。

> **デモ専用**：App Service Builder はプレビューで、開発・テスト向けです。実際の取引や個人情報・機密情報は扱わず、架空のデータを使用してください。見積書は税務・帳票の実務要件に対応するものではありません。

## デモの使い方

1. アプリを開きます。架空のサンプルが入力されています。「サンプルを入力」でいつでも戻せます。
2. お客様名、発行日、件名、明細を編集し、「見積書を作成」を押します。
3. プレビューを確認し、「印刷・PDF 保存」を押します。ブラウザーの印刷画面で、プリンターまたは PDF 保存先を選びます。
4. 内容を変更するとプレビューは無効になります。再度「見積書を作成」を押して更新してください。

明細は最大20件、数量は1〜9,999の整数、単価は0〜100,000,000円の整数です。小計に一律10%を掛け、消費税の円未満を切り捨てます。数量・単価などの明細は計算のためサーバーに送信されます。データベースやストレージは使わず、アプリは入力内容を保存しません。入力はページ内のみで保持され、再読み込みで消えます。保存した PDF は利用者自身で管理してください。

## 仕組み

```text
GitHub リポジトリ / ソース ZIP
  └─ Python コード + 画面 + builder.yaml
                ↓
App Service Builder がビルド → バージョンを作成 → デプロイ
                ↓
HTTPS URL → FastAPI が画面を配信し、明細の計算 API を提供
                └─ /health によるデプロイ時のヘルスチェック
```

`builder.yaml` は Python 3.14、Web プロセスの起動コマンド、待受ポート `8080`、ヘルスチェックを指定しています。ビルドは `requirements.txt` を利用します。FastAPI は画面と API を同じ URL から提供するため、フロントエンドの別ビルドやデータベースは不要です。画面内のフローは概念説明で、実際の稼働状況を示すものではありません。

## ポータルからデプロイする

ポータルは [Azure App Service Builder ポータル](https://builder.appservice.azure.com/)です。通常の Azure Portal の App Service 作成手順ではありません。以下は GitHub からの手順です。ローカルツールなしでも実行でき、コード更新後は新しいバージョンをデプロイできます。

### 準備

- Azure サブスクリプションと、`Microsoft.Web/builderApps` の作成・デプロイ権限。リソースグループを新規作成する場合はその権限も必要です。
- 料金とサブスクリプションの利用条件を事前に確認してください。公式資料で利用可能とされるリージョンは **West US 2 (`westus2`)** です。最新の[リージョン情報](https://builder.appservice.azure.com/docs/resources/regions/)も確認してください。
- このプロジェクトを GitHub 上の自分のリポジトリに用意し、ルートに `builder.yaml` がある状態でコミット・プッシュします。Builder が取得するのはローカルの未コミット変更ではなく、選択したブランチの GitHub 上のソースです。
- GitHub アカウントと対象リポジトリに対する App Service Builder GitHub App のアクセス権。組織の承認が必要な場合があります。

### 作成と公開

1. Builder ポータルにサインインし、サブスクリプションを選んで **Create** を選択します。
2. **Choose approach** で **Let Builder handle it** を選びます。
3. **Connect GitHub** で **Use my repository** を選び、アカウント、リポジトリ、ブランチを指定します。必要に応じて **Install GitHub App** を選んで対象リポジトリへのアクセスを許可し、**Refresh access** します。
4. **Authentication** で利用者のサインインを設定します。組織内デモでは、選択可能なら組織の職場アカウントによるサインインを要求してください。**Off** は匿名公開を意図する場合にのみ選びます。
5. **App details** でアプリ名、サブスクリプション、リソースグループ、**West US 2** を指定し、**Review and create** で確認して **Create and deploy** を選びます。
6. **Versions** でビルドとデプロイの完了を待ち、必要なら **View logs** を確認します。**Overview** の **Browse** から公開 URL を開き、見積書を作成して動作を確認します。`/health` も HTTP 200 を返します。バージョンの作成やリクエスト受付だけでは公開完了ではありません。
7. コードの変更を GitHub にプッシュし、新しいバージョンをデプロイします。**Versions** ではビルドログや履歴を確認でき、保持されている過去のバージョンを再デプロイできます。

**GitHub を使わない場合**：作成時に **ZIP deploy** を選び、ソース ZIP をアップロードします。ZIP の直下に `builder.yaml`、`app.py`、`requirements.txt`、`static` フォルダーを配置してください。親フォルダーごと圧縮して `builder.yaml` が一階層深くならないようにします。仮想環境、`.env`、認証情報、キャッシュは含めません。詳細は[公式 ZIP ガイド](https://builder.appservice.azure.com/docs/guides/deploy-zip-source/)を参照してください。

### 終了後

Builder ポータルのアプリ一覧またはアプリの **Settings** から、このデモ用アプリを **Delete** し、削除完了まで確認します。アプリの削除は GitHub リポジトリやリソースグループ、別途作成したサービスを削除しません。別リソースを作成した場合は所有者と削除対象を確認してください。

## Builder CLI（補足）

コマンドを使う場合は [Builder CLI の公式クイックスタート](https://builder.appservice.azure.com/docs/quickstarts/builder-cli/)に従い、リリースの CLI アーカイブを取得して Node.js 22 以降と npm でインストールします。通常の Azure CLI の App Service デプロイコマンドではありません。以下は PowerShell の例です。既存のリソースグループを使用します。

```powershell
builder login
builder app create
# 対話画面で GitHub repository、サブスクリプション、既存リソースグループ、
# West US 2、リポジトリとブランチを指定

builder app deploy --name "<app-name>" `
  --subscription "<subscription-id>" --resource-group "<resource-group>"
builder app show --name "<app-name>" `
  --subscription "<subscription-id>" --resource-group "<resource-group>"
```

上記は GitHub に接続したアプリをデプロイします。出力された URL をブラウザーで開き、アプリと `/health` を確認してください。GitHub を使わない場合は [ZIP ソース手順](https://builder.appservice.azure.com/docs/guides/deploy-zip-source/)を参照してください。`builder manifest validate` によるローカル検証は任意で、互換性のある .NET 10 ランタイムが別途必要です。

終了時は対象を確認してから削除します。

```powershell
builder app delete --name "<app-name>" `
  --subscription "<subscription-id>" --resource-group "<resource-group>"
```

## ローカルで試す

Python 3.14 を推奨します。以下は Windows PowerShell の例です。

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn app:app --host 127.0.0.1 --port 8080
```

ブラウザーで `http://127.0.0.1:8080/` を開きます。停止は `Ctrl+C` です。

テストは `requirements-dev.txt` をインストールした後に実行できます。

```powershell
.\.venv\Scripts\python -m pip install -r requirements-dev.txt
.\.venv\Scripts\python -m unittest discover -s tests
```

## 参考資料

- [Python アプリの公式チュートリアル](https://builder.appservice.azure.com/docs/tutorials/python/)
- [ポータルのクイックスタート](https://builder.appservice.azure.com/docs/quickstarts/portal/)
- [builder.yaml ガイド](https://builder.appservice.azure.com/docs/guides/builder-yaml/)
- [プレビューの機能・制限](https://builder.appservice.azure.com/docs/resources/feature-status/)
