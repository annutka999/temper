# TEMPER — версия 74

Готовый статический лендинг. Вход: `index.html`.
HTML, CSS, JS, изображения, локальные шрифты, 3D-модель GLB и паспорт находятся в этом каталоге.
Сборка, Node.js и npm не требуются.

## Локальный запуск
Откройте терминал в папке TEMPER и выполните:
```bash
python3 -m http.server 8000
```
Откройте http://localhost:8000. Остановить сервер: Ctrl+C.

## Публикация
Создайте на GitHub пустой публичный репозиторий temper (без README и лицензии).
Из папки TEMPER:
```bash
git init
git add .
git commit -m "Publish TEMPER landing"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/temper.git
git push -u origin main
```
Замените YOUR_USERNAME на свой логин GitHub.
Settings → Pages → Deploy from a branch → main → /(root) → Save.
Ссылка после успешного развёртывания: https://YOUR_USERNAME.github.io/temper/

Обновление:
```bash
git add .
git commit -m "Update TEMPER landing"
git push
```

Важно: в публичной версии доступны имя автора и скачиваемые материалы (паспорт, модель GLB).
Заказ демонстрационный, без платежей и отправки данных.
