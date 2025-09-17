# Nextbite アプリ仕様書 & 実装計画 v0.1（2025-09-07）

---

## 0. ドキュメントの目的

Nextbite は **断続的断食（Intermittent Fasting）** を支援するモバイルアプリです。本書は、御主人様が提示した初期仕様を正式化し、即着手できるよう**実装計画・設計補足**までを一体でまとめたものです。

---

## 1. 概要（要件の再掲）

* **目的**: 断食時間の記録・管理と可視化
* **主要プラットフォーム**: Windows Web（検証用）、Android、iOS
* **技術スタック**:

  * **ナビゲーション**: React Navigation + メニュー（タイマー/履歴に移動できれば形式は不問）
  * **状態管理**: Zustand（`store.ts`）
  * **ストレージ**: AsyncStorage（履歴保存）
  * **UI**: React Native + `react-native-svg`（プログレスリング）
  * **多言語対応**: `node-polyglot` + `expo-localization`
* **アプリ構成（予定）**:

```
app/
 ├─ _layout.tsx       （タブレイアウト）
 ├─ timer.tsx         （タイマー画面: 断食時間選択・管理）
 └─ history.tsx       （履歴画面: 過去データ表示・言語切替）

components/
 └─ ProgressRing.tsx  （進捗リングコンポーネント）
```

---

## 2. 画面・機能詳細

### 2.1 ナビゲーション（`_layout.tsx`）

* React Navigation で **Timer** / **History** の2ルートを提供
* 画面間移動のためのメニューを常時提供（タブ/ボトムバー/ヘッダメニュー等、形式は問わない）
* 多言語対応のタイトル表示（翻訳キー: `tabs.timer`, `tabs.history`）
* 横スワイプは任意（必須ではない）

### 2.2 タイマー画面（`timer.tsx`）

* デフォルト断食時間: **16h**
* 断食開始時刻の入力・更新（Start / Stop / Update）
* 更新ルール:
  * 開始時刻の**過去日付への修正**を許可
  * **実行中・完了後のいずれでも**更新可能
  * 入力は**クイックオフセット**（例: -15m/-30m/+15m/+30m）で行い、手動タイムピッカーは使用しない
* 進行状況: `ProgressRing` に円形表示
* 残り時間: `HH:MM:SS` 表示、リアルタイムで更新される。断食開始時間は現在より過去の時間プラス断食開始時間から現在までの経過時間。
* 予定終了時間:`HH:MM:SS` 表示、残り時間と同じくリアルタイムで更新される。
* プリセット: **12h / 14h / 16h / 18h**
* 選択値は Zustand 経由で永続化
* ネイティブ通知（Android / iOS）で終了時に通知

### 2.3 履歴画面（`history.tsx`）

* AsyncStorage から履歴取得
* 言語切替（日本語 / 英語／将来的に選択式で追加）
* 履歴項目: 開始日時 / 終了日時 / 継続時間（分）/ 成功・中断ステータス
* `FlatList` で表示

### 2.4 コンポーネント `ProgressRing.tsx`

* `react-native-svg` によるラジアル進捗
* Props: `progress (0-1)`, `radius`, `stroke`, `color`, `bgColor`

---

## 3. 設定ファイル

* `app.json`: Expo 設定（アイコン、スプラッシュ、Android/iOS パッケージ名等）
* `package.json`: 依存関係（Expo SDK 53, React 19, React Native 0.79.5 など）
* `tsconfig.json`: TypeScript（`strict: true`）

> **メモ**: Expo SDK / RN / React の厳密なバージョンはテンプレ生成後に Lock。互換性警告の有無で微調整。

---

## 4. 設計補足（実装前に固める点）

### 4.1 状態管理（Zustand）

```ts
// store.ts（叩き台）
export type FastPreset = 12 | 14 | 16 | 18;
export type FastStatus = 'idle' | 'running' | 'completed' | 'aborted';

export interface FastSession {
  id: string;             // uuid
  startAt: number;        // epoch ms
  endAt?: number;         // epoch ms (実際の終了時刻)
  plannedEndAt?: number;  // epoch ms (開始時に算出する「終了予定時刻」)
  targetHours: FastPreset;
  status: FastStatus;     // running/completed/aborted 等
  success?: boolean;      // 履歴表示のための成否フラグ（completed=true, aborted=false）
  durationMin?: number;   // 計算結果をキャッシュ（endAt - startAt）
}

export interface NextbiteState {
  preset: FastPreset;                     // 現在のデフォルト
  current?: FastSession;                  // 進行中セッション
  history: FastSession[];                 // 過去履歴（新→旧）
  setPreset: (p: FastPreset) => void;
  start: (startAt?: number) => void;
  updateStart: (startAt: number) => void;
  stop: (endAt?: number, aborted?: boolean) => void;
  load: () => Promise<void>;
  hydrate: (snapshot: Partial<NextbiteState>) => void;
}
```

* **永続化**: `zustand/middleware` + AsyncStorage (`persist`) を使用（単一キー `nb/state` に集約、`schemaVersion` を保持）
* **計算**: 残り時間は `targetHours - (now - startAt)` で算出（タイマーは `setInterval` or `expo-task-manager` ではなく通常の前景タイマー）

### 4.2 データモデル（AsyncStorage）

* 単一スライス `nb/state` に `{ schemaVersion, preset, current, history, lang }` を保存
* `schemaVersion`: 1（マイグレーションの雛形を用意）
* 履歴保持: 最新500件を保持し、超過分は挿入時に古いものから削除

#### 4.2.1 終了予定時刻と履歴整合性（定義）

* **定義**

  * `plannedEndAt` = `startAt + targetHours * 60 * 60 * 1000`（開始時・またはプリセット変更時に再計算）
  * `actualStop` = ユーザー操作時刻、または自動完了検知時の時刻
  * `endAt` = 完了セッションでは `max(plannedEndAt, actualStop)`、中断では `actualStop`
* **UI 表示**

  * タイマー画面は `remaining = max(0, plannedEndAt - now)` を表示し、予定終了時刻も `plannedEndAt` を基準にリアルタイム更新する。
  * 時刻モデル & TZ/DST: 時刻は epoch ms（UTC）で保存。端末のタイムゾーン/DST が変化した場合は、意図したローカル継続時間を維持するよう `plannedEndAt` を再計算し、残り時間/予定終了表示と通知を再スケジュールする。
* **ステータスと履歴の扱い**

  1. **手動停止（予定前）**: `stop(aborted=true)` → `status = 'aborted'`, `endAt = actualStop(now)`, `success=false`。
  2. **手動停止（予定後）**: 停止時に `actualStop >= plannedEndAt` の場合 → `status = 'completed'`, `endAt = max(plannedEndAt, actualStop)`, `success=true`。
  3. **自動完了検知**: 前景復帰や起動時に `now >= plannedEndAt` かつ `status='running'` の場合 → `status='completed'`, `endAt = now`（正確時刻が未検出の場合は `plannedEndAt` を採用可）, `success=true` に確定。
* **継続時間の算出**

  * `durationMin = floor((endAt - startAt) / 60000)`。
  * completed ケースは `endAt = max(plannedEndAt, actualStop)` を用いて算出し、予定超過分も反映する。
* **通知再スケジュール**

  * `start` / `updateStart` / プリセット変更 / TZ/DST 変更時に `plannedEndAt` を再計算し、ローカル通知を再スケジュールする。

### 4.3 通知設計

* ライブラリ: `expo-notifications`
* 設定: 初回起動時に権限取得（iOS: 明示ダイアログ / Android: 13+ 権限）
* 終了予定時刻にローカル通知をスケジュール
* Android: 通知チャネル `fasting-default` を作成
* 新規スケジュール前に、現行セッションの既存通知をキャンセル
* アプリ起動時にアクティブセッションのスケジュールと実際を突合
* Web では通知を無効化し、代替の情報バナーを表示
* アプリを再起動してもスケジュールが残るように復元

### 4.4 i18n 設計

* `node-polyglot` + `expo-localization`
* 翻訳キー例:

```json
{
  "tabs": {"timer": "Timer", "history": "History"},
  "timer": {
    "title": "Intermittent Fasting",
    "start": "Start", "stop": "Stop", "update": "Update",
    "remaining": "Remaining",
    "preset": {"h12": "12h", "h14": "14h", "h16": "16h", "h18": "18h"}
  },
  "history": {"title": "History", "status": {"success": "Success", "aborted": "Aborted"}}
}
```

* 端末ロケールで初期言語を選択、履歴画面から変更可能

### 4.5 UI/UX 指針（要点）

* タイマー中央に ProgressRing、下部に残り時間 / プリセット（SegmentedControls相当）
* ボタンは **Start / Stop / Update** を横並び（モバイル端でタップ容易）
* History は逆時系列でカード表示（成功は○、中断は×アイコン）
* 言語: 端末ロケールを初期値とし、`nb/lang` にユーザー選択を保存（即時反映）

### 4.6 エラー・例外処理

* 通知権限が拒否されてもアプリは動作。UI で情報表示
* AsyncStorage 失敗時: スナックバーで再試行導線

---

## 5. テンプレ・依存関係（初期案）

```bash
npx create-expo-app nextbite -t blank@latest
# 必須
npm i @react-navigation/native @react-navigation/bottom-tabs zustand node-polyglot
expo install react-native-screens react-native-safe-area-context react-native-gesture-handler react-native-reanimated react-native-svg
expo install expo-localization expo-notifications
# 型 & 補助
npm i -D typescript @types/react @types/react-native
```

---

## 6. リリースまでの実装計画

### フェーズ0: プロジェクト起動（Day 0-1）

* リポ作成・CICD（EAS）ひな形
* React Navigation + メニュー骨格
* Zustand / AsyncStorage 準備

### フェーズ1: コア機能（Day 2-5）

* タイマー（Start/Stop/Update）
* プリセット選択 & 永続化
* ProgressRing 描画
* 残り時間カウントダウン

### フェーズ2: 通知 & 履歴（Day 6-8）

* 終了時刻の通知スケジュール
* 履歴保存・表示（成功/中断）

### フェーズ3: 多言語 & 仕上げ（Day 9-10）

* i18n 実装（JA/EN）
* 端末ロケール検出
* 細部 UI/アクセシビリティ調整

> **初回β提出目安**: 10営業日想定（2025-09-19 前後）

---

## 7. マイルストーン & 成果物

| 日付（目安） | マイルストーン  | 成果物                       |
| ------ | -------- | ------------------------- |
| 09/08  | プロジェクト起動 | Repo / Expo起動 / 画面骨格      |
| 09/12  | コア機能完成   | タイマー・プリセット・リング            |
| 09/16  | 通知・履歴    | 通知動作 / 履歴保存・表示            |
| 09/19  | 多言語・β    | JA/EN / βビルド（Android/iOS） |

---

## 8. テスト計画（抜粋）

* **ユニット**: 残り時間計算、履歴整形
* **E2E（任意）**: Detox で Start→Stop→履歴
* **デバイス**: Android 14 実機、iOS 18 シミュ

---

## 9. リスクと対策

* **通知権限の差異**: iOS/Android で挙動差 → 実機確認、権限UIを案内
* **バックグラウンド挙動**: 長時間タイマーは OS 管理に依存 → 終了時刻の**スケジュール通知**を主とし、前景タイマーは補助
* **バージョン整合性**: Expo SDK/React/RN の相性 → 生成テンプレに追従、Lockfile 固定

---

## 10. 将来拡張（ロードマップ候補）

* 履歴**グラフ可視化**（週/30日/90日）
* **マネタイズ**（広告 / プレミアム：高度な統計、追加プリセット、カスタム断食、ホームウィジェット）
* クラウド同期（expo-secure-store + 任意BaaS）
* Apple Health / Google Fit 連携

---

## 11. 次アクション（ToDo）

*

---

### 付録A: 参考ワイヤー（簡易）

```
[TIMER]
┌─────────────────────────┐
│      (ProgressRing 75%)          │
│      Remaining: 04:12:33         │
│  [ 12h ] [ 14h ] [ 16h ] [ 18h ] │
│  [ Start ] [ Stop ] [ Update ]   │
└─────────────────────────┘

[HISTORY]
┌─────────────────────────┐
│  2025-09-06 20:00 → 09-07 12:00  ○  |  960 min │
│  2025-09-05 21:00 → 09-06 11:00  ×  |  720 min │
└─────────────────────────┘
```

---

> 以上。これを基に着手し、進捗はこの Canvas で更新します。
