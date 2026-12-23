# AION 2 AcanaBuild

Bảng tính cấp độ kỹ năng (Active / Passive) và bộ 6 thẻ Arcana cho 9 class trong AION 2.

- **Trang web (GitHub Pages)**: https://srymcfear.github.io/Aion2-AcanaBuild/

## Tính năng chính
- Chọn 9 class AION 2, tùy chọn 4–5 kỹ năng Active và 4 kỹ năng Passive.
- Tự động tính cấp độ kỹ năng: `Base (10) + Daevanion (4) + Gear + 6 thẻ Arcana (Unique, 4 slot/thẻ)`.
- Chuyển đổi chế độ hiển thị **Chi tiết / Chỉ tên skill** và chia sẻ cấu hình qua URL.

## Chạy local

```bash
cd web
npm install
npm run dev
```

## Cập nhật dữ liệu từ nguồn

```bash
uv sync
uv run python scripts/scrape_skills.py
uv run python scripts/scrape_arcana.py
```
