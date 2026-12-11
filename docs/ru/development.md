# Разработка

Перевод. Основной текст — [английский](../development.md). Если тексты расходятся, верен английский.

Правила игры — в [concept.md](concept.md). Здесь стек, сеть первой версии и то, как на этой машине запускать работу.

## Стек

| Слой | Где работает | Чем |
| --- | --- | --- |
| Доска, кабинет, анимация | Браузер, статика на Vercel | Vite, React, TypeScript |
| Доказательства `drop` и `land`, ноты очков | Браузер | PXE на WASM, пакет `@aztec-labs/aztec.js` |
| Контракт | Тестнет Aztec | Noir и Aztec.nr той же версии, что сеть |
| Оплата транзакций Aztec | Тестнет | Sponsored FPC, соль `0` |
| Узел | Публичный RPC | `https://aztec-testnet.drpc.org` |
| Маяк | drand quicknet, затем Sepolia | Keeper на VPS шлёт раунд в L1, inbox переносит его в Aztec |
| `expire` и пачка путей | VPS | Тот же keeper, комиссия Aztec через Sponsored FPC |

Свой узел Aztec не поднимаем. Сайт отдаёт Vercel. Keeper на VPS только отправляет транзакции и не подключается к уже работающему на машине веб-серверу.

Публичный RPC отвечает `Access-Control-Allow-Origin: *`. Браузер с домена Vercel ходит в него напрямую, отдельная прокси не нужна.

Клиентский проект появится в `web/`. Контракт — в `contracts/`. Keeper — в `keeper/`, вместе с сообщением маяка. До этого каталогов нет.

## Сеть

Первая версия — тестнет. Мейннет (в документации Aztec он называется Alpha) позже, и там транзакции игрока оплачивает его кошелёк. Sponsored FPC на мейннете нет.

Живой узел 11 декабря 2026 отвечает версией **6.1.0**. Страница установки Aztec всё ещё показывает пример с `6.0.0`. Код, CLI и пакеты пиним по ответу узла, не по примеру на той странице.

| Параметр | Значение |
| --- | --- |
| Версия | `6.1.0` |
| RPC | `https://aztec-testnet.drpc.org` |
| L1 | Sepolia, chain id `11155111` |
| Rollup version | `679261766` |
| Rollup | `0x1f435a7F2dA358caF887A470FAeEE7d5D5f4eFBA` |
| L1→L2 inbox | `0x7cdC32Dd7d008870A95f1837Ffd7229ef676EF8A` |
| Sponsored FPC | `0x2d8fff82a3b0c15d0a89169e7d8d043e079ab94d52031f1de1e4972ebad169d3` |
| Обозреватели | [testnet.aztecscan.xyz](https://testnet.aztecscan.xyz), [aztecexplorer.xyz](https://aztecexplorer.xyz/?network=testnet) |
| drand | quicknet, `https://api.drand.sh`, цепочка `52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971` |

Адрес Sponsored FPC опубликован на [странице сетей Aztec](https://docs.aztec.network/networks). Кошелёк получает тот же адрес из артефакта контракта с солью `0`. Если регистрация посчитает другой адрес, деплой останавливаем и сверяем версию пакетов.

`npm run check` сравнивает RPC и последний раунд drand с этой таблицей. Расхождение значит, что тестнет сменил версию: сначала обновляем пин, потом контракт и клиент.

Копия параметров для скриптов — `.env.example`. Секретов там нет. Локальные значения кладутся в `.env`, он не коммитится.

## Оплата

Каждая транзакция Aztec в первой версии уходит с `SponsoredFeePaymentMethod`. Это деплой контракта, создание счёта, `drop`, `land`, а также `expire` и публикация пачки у keeper. Sponsored FPC уже развёрнут на тестнете. Свой спонсорский контракт не деплоим и не пополняем.

Плательщик комиссии в транзакции — этот канонический контракт. Адрес игрока и очки в публичные поля игры не пишутся. Способ оплаты задаёт кошелёк в аргументе `fee`, игровой контракт его не содержит. На мейннете тот же вызов получит оплату из счёта игрока.

Сообщение с раундом drand — транзакция Ethereum, не Aztec. Её газ Sponsored FPC не покрывает. Ключ keeper и `L1_RPC_URL` появятся вместе с keeper. Пока их нет: в `.env.example` поля пустые.

## Машина

Репозиторий лежит на Windows. Клиент и `npm run check` запускаются отсюда: Node `24.16.0` уже стоит, Vercel CLI `56.5.0` вошёл как `pittpv`.

Проект Vercel привязан к этому каталогу: команда `pittpvs-projects`, имя `plonko`. Сборки ещё нет: пресет Vite, каталог выдачи `dist`. Как выкладывать клиент, репозиторий и keeper — в [deploy.md](deploy.md). Английская версия — [../deploy.md](../deploy.md). До появления `web/` команду `vercel deploy` не вызываем.

Контракты компилирует CLI Aztec. Его установщик — bash, поэтому он стоит в Ubuntu WSL, не в PowerShell. Постановка и повторная постановка версии `6.1.0` из каталога репозитория:

```bash
wsl -d Ubuntu -- bash scripts/wsl-install-aztec.sh
```

Скрипт ставит в WSL Node `24.16.0`, если текущий старше требования Aztec (`24.15.0`), затем официальный установщик `6.1.0`. Инструменты оказываются в `/root/.aztec`. Установщик дописывает `PATH` в конец `.bashrc`, а неинтерактивный bash из этого файла выходит раньше, поэтому скрипт добавляет тот же `PATH` в `/root/.profile`. Дальше из PowerShell, login-оболочкой:

```bash
wsl -d Ubuntu -- bash -lc "aztec --version"
```

Ответ CLI занимает около двадцати секунд: это запуск самого `aztec`, не зависание сети.

Локальная сеть `aztec start --local-network` нужна только чтобы гонять логику контракта без доказательства. Первая версия продукта — тестнет, там доказательство обязательно. Локальную сеть сами не держим запущенной.

## Сервер

Адрес, порт, пользователь и пароль лежат в `.env`: `SERVER_IP`, `SERVER_PORT`, `SERVER_USER`, `SERVER_PASSWORD`. Этот файл git не видит. В `.env.example` те же имена без значений.

Машина общая. На ней уже работают nginx, Docker, PostgreSQL и чужие сайты. Для PLONKo занят только `/opt/plonko` с правами `700`. Nginx, контейнеры, чужие unit-файлы, `/var/www`, `/srv` и `/opt/apps` не меняются. Keeper, когда появится, не слушает 80 и 443 и не встаёт в чужой reverse proxy.

## Первый счёт на тестнете

Счета по умолчанию на тестнете нет. Когда CLI на месте, счёт разработчика создаётся так. Первая транзакция скачивает ключи доказательства и может идти долго. `Timeout awaiting isMined` значит, что транзакция ещё в сети.

```bash
wsl -d Ubuntu -- bash -lc 'export NODE_URL=https://aztec-testnet.drpc.org
aztec-wallet register-contract --node-url "$NODE_URL" --alias sponsoredfpc contracts:SponsoredFPC SponsoredFPC --salt 0
aztec-wallet create-account --node-url "$NODE_URL" --alias plonko-dev --payment method=fpc-sponsored,fpc=contracts:SponsoredFPC'
```

Ключи этого счёта остаются в домашнем каталоге WSL (`/root/.aztec`), не в репозитории.

В клиенте оплата выглядит так же: артефакт Sponsored FPC регистрируется в кошельке, и каждый `send` получает метод оплаты.

```typescript
import { SponsoredFeePaymentMethod } from "@aztec-labs/aztec.js/fee/testing";

const paymentMethod = new SponsoredFeePaymentMethod(sponsoredFpcAddress);

await contract.methods.drop(/* ... */).send({
  from: player,
  fee: { paymentMethod },
});
```

Пакеты клиента фиксируются на `6.1.0`: `@aztec-labs/aztec.js` и контракт спонсора из `@aztec-labs/noir-contracts.js`. Шаблон контракта берётся у поставленного `aztec` / `aztec-nargo` этой же версии, тег зависимости вручную не выбирается.

## Порядок работы

1. Контракт на Noir: `drop`, `land`, `expire`, нота очков на шар, хеш доски в квитанции. Проверка на тестнете через Sponsored FPC.
2. Клиент Vite в `web/`: доска 8/12/16, шар на кромке, дуга по битам пути, кабинет как сумма своих нот. PXE в браузере, RPC — публичный тестнет.
3. Сборка `web/` на Vercel из уже подключённого аккаунта.
4. Keeper на VPS: раунд drand в inbox Sepolia, `expire`, публикация пачки путей. Комиссия Aztec у него тоже через Sponsored FPC, газ Sepolia — его собственный ключ.

Счёт на тестнете из раздела выше создаётся перед первым деплоем контракта.
