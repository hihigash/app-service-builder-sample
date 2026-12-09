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

`builder.yaml` は Python 3.14、Web プロセスの起動コマンド、待受ポート `8080`、ヘルスチェックを指定しています。ビルドは `requirements.txt` を利用します。FastAPI は画面と API を同じ URL から提供するため、フロントエンドの別ビルドやデータベースは不要です。

## デプロイ方法の選び方

このデモは次のいずれかの方法で App Service Builder に公開できます。**AI エージェントやスキルの利用は任意（オプション）**で、AI サービスがなくてもポータルや Builder CLI だけで利用できます。

- **コーディングエージェントでデプロイする（任意）**：GitHub Copilot CLI や Claude Code を使っている場合、公式スキルを追加すると確認からデプロイまで対話的に進められて手軽です。
- **ポータルからデプロイする**：ブラウザーだけで完結します。AI ツールもローカル CLI も不要です。
- **Builder CLI（補足）**：ターミナルから直接コマンドを実行します。AI ツールは不要です。

## コーディングエージェントでデプロイする（スキル利用・任意）

> **オプション機能です**：App Service Builder の利用に AI ツールやスキルは必須ではありません。AI ツールを使わない場合は、後述の **ポータルからデプロイする** または **Builder CLI（補足）** へ進んでください。

すでに GitHub Copilot CLI や Claude Code を使っている場合、App Service Builder の公式スキル（`app-service-builder`）を追加すると、リポジトリの確認、`builder.yaml` や前提条件のチェック、デプロイ計画の提示、公開後の `/health` 確認やトラブルシュートまでを対話的に進められます。スキルは読み取り専用の確認から始まり、ファイル変更・アプリ作成・ソース接続・デプロイはそれぞれ承認を得てから実行されます。

### スキルを使う場合の準備

- スキルを追加するコーディングエージェント（GitHub Copilot CLI または Claude Code のプラグイン対応版）
- エージェントからデプロイを実行する場合は [Builder CLI](https://builder.appservice.azure.com/docs/quickstarts/builder-cli/)（Node.js 22 以降が必要。ローカルの `builder manifest validate` を使う場合のみ .NET 10 ランタイムが別途必要）。**プラグインの追加だけでは Builder CLI はインストールされず、Azure / GitHub の権限も付与されません。**
- Azure サブスクリプション、`Microsoft.Web/builderApps` の作成・デプロイ権限、既存の専用リソースグループ（Builder CLI はリソースグループを新規作成しないため事前に用意）、リージョン **West US 2 (`westus2`)**。
- GitHub ソースを使う場合は Git、GitHub CLI（`gh`）、対象リポジトリへの App Service Builder GitHub App のアクセス権。ローカルフォルダーからの ZIP デプロイを選ぶ場合は GitHub 関連の準備は不要です。

プラグインとスタンドアロンのスキルは両方入れず、どちらか一方のみを使用してください。

### 1. GitHub Copilot CLI にスキルを追加する

```shell
copilot plugin marketplace add microsoft/azure-app-service-builder
copilot plugin install builder@azure-app-service-builder
copilot skill list
```

`app-service-builder` が一覧に表示されることを確認します。呼び出す際は、プロンプトで **App Service Builder** を明示するか、`/app-service-builder` を指定してください。

### 2. Claude Code にスキルを追加する

```shell
claude plugin marketplace add microsoft/azure-app-service-builder
claude plugin install builder@azure-app-service-builder
claude plugin list
```

インストールスコープの選択が表示された場合は用途に合うものを選びます。スキルが認識されない場合は新しいセッションを開始してください。呼び出す際は、プロンプトで **App Service Builder** を明示するか、`/builder:app-service-builder` を指定します（スタンドアロン配置の場合は `/app-service-builder`）。

> プラグイン非対応のコーディングエージェントを使う場合は、[公式の Agent skills ガイド](https://builder.appservice.azure.com/docs/quickstarts/agent-skills/)にあるスタンドアロン配置や、`https://builder.appservice.azure.com/docs/llms.txt` と [Agents start here](https://builder.appservice.azure.com/docs/quickstarts/agents-start-here/) を渡す方法を利用できます。

### 3. エージェントに依頼してデプロイする

このリポジトリのルートでエージェントを開き、まずは読み取り専用の確認から始めます。

1. **リポジトリと前提条件の確認（読み取り専用）**

   ```text
   App Service Builder のスキルを使ってこのリポジトリを確認してください。
   ランタイムや構成、builder.yaml の内容、デプロイに必要な前提条件を説明してください。
   ファイルの編集、依存関係のインストール、アカウント変更、クラウド操作はまだ実行しないでください。
   ```

2. **デプロイ計画の確認と実行**（`<...>` は自分の値に置き換えてください）

   ```text
   App Service Builder を使って、このリポジトリ（ソースルート .）をデプロイする計画を立ててください。
   対象はサブスクリプション <subscription-id>、リソースグループ <resource-group>、リージョン westus2、アプリ名 <app-name> です。
   現在のブランチ・アカウント・プッシュ済みソース・既存アプリの状態を先に確認し、
   アプリ作成・ソース接続・デプロイを分けて説明し、それぞれ承認を待ってから実行してください。
   完了後は公開 URL と /health の確認結果も報告してください。
   ```

   GitHub ソースを使う場合は、変更をコミット・プッシュしてから依頼してください（ローカルの未コミット変更はデプロイされません）。GitHub を使わずローカルフォルダーから ZIP デプロイしたい場合は、その旨をプロンプトで伝えます。ビルド成功やリクエスト受付だけでは公開完了ではないため、エージェントの報告に加えてブラウザーでも画面と `/health` を確認してください。

3. **終了後の後片付け**

   デモ終了後は、エージェントに「App Service Builder を使って `<app-name>` を削除する計画を示し、承認後に削除してください」と依頼するか、後述の **Builder CLI（補足）** の手順でアプリを削除します。アプリの削除では GitHub リポジトリやリソースグループは削除されません。

## ポータルからデプロイする

ローカルツールを使わずにブラウザーだけで進めたい場合は、ポータルからデプロイできます。ポータルは [Azure App Service Builder ポータル](https://builder.appservice.azure.com/)です。通常の Azure Portal の App Service 作成手順ではありません。以下は GitHub からの手順です。コード更新後は新しいバージョンをデプロイできます。

### 準備

- Azure サブスクリプションと、`Microsoft.Web/builderApps` の作成・デプロイ権限。リソースグループを新規作成する場合はその権限も必要です。
- 料金とサブスクリプションの利用条件を事前に確認してください。公式資料で利用可能とされるリージョンは **West US 2 (`westus2`)** です。最新の[リージョン情報](https://builder.appservice.azure.com/docs/resources/regions/)も確認してください。
- このプロジェクトを GitHub 上の自分のリポジトリに用意し、ルートに `builder.yaml` がある状態でコミット・プッシュします。Builder が取得するのはローカルの未コミット変更ではなく、選択したブランチの GitHub 上のソースです。
- GitHub アカウントと対象リポジトリに対する App Service Builder GitHub App のアクセス権。組織の承認が必要な場合があります。

このリポジトリは、選択したブランチ（例：`main`）のリポジトリルートをソースに指定します。ソースルートは `.` で、その直下に `builder.yaml` があります。

**認証は別々です**：Azure へのサインインはアプリの管理用、GitHub へのサインインと GitHub App のアクセス許可はソース取得用です。後述の **Authentication** は公開アプリの利用者向けで、管理権限や GitHub のアクセス権を付与するものではありません。このデモは外部サービスを使わないため、**Connections の設定は不要**です。

**自動デプロイ**：GitHub ソースを新規接続すると、接続したブランチへのプッシュによる自動デプロイが既定で有効になります。手動で公開タイミングを管理する場合は、**Settings → Deployment Settings → Automatic deployments** を無効にしてから変更をプッシュしてください。

### 作成と公開

1. Builder ポータルにサインインし、サブスクリプションを選んで **Create** を選択します。
2. **Choose approach** で **Let Builder handle it** を選びます。
3. **Connect GitHub** で **Use my repository** を選び、アカウント、リポジトリ、ブランチを指定します。必要に応じて **Install GitHub App** を選んで対象リポジトリへのアクセスを許可し、**Refresh access** します。
4. **Authentication** で利用者のサインインを設定します。組織内デモでは、選択可能なら組織の職場アカウントによるサインインを要求してください。**Off** は匿名公開を意図する場合にのみ選びます。
5. **App details** でアプリ名、サブスクリプション、リソースグループ、**West US 2** を指定します。リソースグループは既存のものを選ぶか、**Create new** で作成できます。この単独デモでは `rg-estimate-demo` などの専用グループにすると、管理・後片付けの対象が明確になります。自動選択されたグループをそのまま使わず、配置先を確認してから **Review and create → Create and deploy** を選びます。
6. **Versions** でビルドとデプロイの完了を待ち、必要なら **View logs** を確認します。アクティブなバージョンのコミットが意図したものか確認し、**Overview → Browse** から公開 URL を開いて見積書を作成します。`/health` は `OK` と HTTP 200 を返します。利用者のサインインを有効にした場合は、認証後のブラウザーで確認してください。バージョンの作成やリクエスト受付だけでは公開完了ではありません。
7. 接続したブランチへ変更をプッシュします。自動デプロイが有効ならビルド・公開が始まります。無効なら **Versions → Start a new deployment** から手動で開始します。更新後も、アクティブなコミットと実際の画面を確認してください。保持されている過去のバージョンは再デプロイできます。

**GitHub を使わない場合**：作成時に **ZIP deploy** を選び、ソース ZIP をアップロードします。ZIP の直下に `builder.yaml`、`app.py`、`requirements.txt`、`static` フォルダーを配置してください。親フォルダーごと圧縮して `builder.yaml` が一階層深くならないようにします。仮想環境、`.env`、認証情報、キャッシュは含めません。詳細は[公式 ZIP ガイド](https://builder.appservice.azure.com/docs/guides/deploy-zip-source/)を参照してください。

### 終了後

Builder ポータルのアプリ一覧またはアプリの **Settings** から、このデモ用アプリを **Delete** し、削除完了まで確認します。アプリの削除は GitHub リポジトリやリソースグループ、別途作成したサービスを削除しません。別リソースを作成した場合は所有者と削除対象を確認してください。

ポータルの **Create new** で作った場合も、リソースグループは自動削除されません。専用グループが不要になったら、中に残っているリソースを確認し、Azure ポータルから別途削除します。グループの削除は中のリソースも削除するため、共有グループは削除しないでください。

## Builder CLI（補足）

エージェントからデプロイする前に CLI を準備する場合や、手動でコマンドを実行する場合は、[Builder CLI の公式クイックスタート](https://builder.appservice.azure.com/docs/quickstarts/builder-cli/)に従い、公式リリースの CLI アーカイブを取得して Node.js 22 以降と npm でインストールします。GitHub ソースを使う場合は Git と GitHub CLI（`gh`）も必要です。スキルやプラグインの追加だけでは CLI はインストールされません。通常の Azure CLI の App Service デプロイコマンドとは別のツールで、`az login` と `builder login` の認証セッションも別です。

**CLI はリソースグループを新規作成しません**。既存グループを用意するか、Azure ポータルのリソースグループ作成画面で専用グループを作っておきます。以下は、このリポジトリのルートで実行する PowerShell の例です。`<...>` は自分の実際の値に置き換えてください。

```powershell
builder login
builder app create
# 対話画面で GitHub repository、サブスクリプション、既存リソースグループ、
# West US 2、リポジトリとブランチを指定

builder doctor --app "<app-name>" `
  --subscription "<subscription-id>" --resource-group "<resource-group>" --json

builder app deploy --name "<app-name>" `
  --subscription "<subscription-id>" --resource-group "<resource-group>"
builder app show --name "<app-name>" `
  --subscription "<subscription-id>" --resource-group "<resource-group>"
```

`builder app create` はアプリ作成とソース接続までで、初回デプロイは後続の `builder app deploy` で開始します。GitHub CLI の既存サインインを利用できますが、Builder GitHub App の対象リポジトリへのアクセスは別途必要です。`builder doctor` の各チェック結果を確認してから進めてください。GitHub 接続時の自動デプロイの既定値はポータルと同じです。

出力された URL をブラウザーで開き、アプリと `/health` を確認してください。GitHub を使わない場合は [ZIP ソース手順](https://builder.appservice.azure.com/docs/guides/deploy-zip-source/)を参照してください。ZIP ソースには GitHub の認証・接続は不要です。`builder manifest validate` によるローカル検証は任意で、互換性のある .NET 10 ランタイムが別途必要です。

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

- [Agent skills クイックスタート（GitHub Copilot CLI / Claude Code）](https://builder.appservice.azure.com/docs/quickstarts/agent-skills/)
- [Agents start here（エージェント向けガイド）](https://builder.appservice.azure.com/docs/quickstarts/agents-start-here/)
- [Python アプリの公式チュートリアル](https://builder.appservice.azure.com/docs/tutorials/python/)
- [ポータルのクイックスタート](https://builder.appservice.azure.com/docs/quickstarts/portal/)
- [Builder CLI のクイックスタート](https://builder.appservice.azure.com/docs/quickstarts/builder-cli/)
- [builder.yaml ガイド](https://builder.appservice.azure.com/docs/guides/builder-yaml/)
- [プレビューの機能・制限](https://builder.appservice.azure.com/docs/resources/feature-status/)
