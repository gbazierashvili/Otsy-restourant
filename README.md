# OtsY • ოცი — რესტორნის ვებგვერდი

რესტორან **OtsY**-ის ონლაინ მენიუ + მართვის პანელი მფლობელისთვის.
სამენოვანი (ქართული / English / Русский), full-stack, დომეინზე გასაშვებად მზად.

---

## 📦 რა შედის

- **საჯარო საიტი** (`/`) — ელეგანტური მენიუ ფოტოებით, კატეგორიებით, ენის გადართვით.
- **მართვის პანელი** (`/admin`) — მფლობელი თავად ცვლის კერძებს, ფასებს, ფოტოებს, კატეგორიებსა და საკონტაქტო ინფორმაციას. პროგრამისტი არ სჭირდება.
- **ბექ-ენდი** — Node.js + Express, SQLite ბაზა (ფაილზე, სერვერის გარეშე).
- **უსაფრთხოება** — დაშიფრული პაროლი (bcrypt), სესიის ტოკენი (JWT, httpOnly cookie), Helmet/CSP, rate-limiting, ფაილის ვალიდაცია.

---

## 🚀 ლოკალური გაშვება (ტესტირებისთვის)

საჭიროა **Node.js 22+** ([nodejs.org](https://nodejs.org)).

```bash
# 1. დამოკიდებულებების დაყენება
npm install

# 2. ბაზის შევსება დემო მენიუთი + admin მომხმარებლით
npm run seed

# 3. სერვერის გაშვება
npm start
```

შემდეგ გახსენი ბრაუზერში:
- საიტი: **http://localhost:3000**
- პანელი: **http://localhost:3000/admin**

### პირველი შესვლა პანელში
```
მომხმარებელი:  admin
პაროლი:        OtsY2024!admin
```
> ⚠️ პირველივე შესვლის შემდეგ შეცვალე პაროლი პანელში: **ანგარიში → პაროლის შეცვლა**.

---

## 🔧 მართვის პანელის შესაძლებლობები

| განყოფილება | რას აკეთებს |
|---|---|
| **კერძები** | ახალი კერძის დამატება, რედაქტირება, წაშლა; ფასი, აღწერა 3 ენაზე, ფოტოს ატვირთვა, ნიშნაკები (ვეგეტარიანული / უგლუტენო / ხელმოწერა), დამალვა/გამოჩენა |
| **კატეგორიები** | მენიუს განყოფილებების მართვა, თანმიმდევრობა |
| **ინფორმაცია** | ტელეფონი, მისამართი, საათები, სოც.ქსელები, „ჩვენ შესახებ" ტექსტი, hero ფოტო |
| **ანგარიში** | პაროლის შეცვლა |

---

## 🚂 გაშვება Railway-ზე (ყველაზე მარტივი, მონაცემები არ იკარგება)

Railway აპს ღრუბელში უშვებს 24/7. **მთავარი წესი:** აუცილებლად მიამაგრე **Volume**,
თორემ ყოველ ხელახალ deploy-ზე მონაცემები (მენიუ, ფასები, ფოტოები) წაიშლება.

### ნაბიჯები
1. ატვირთე პროექტი **GitHub**-ზე (ახალი repository).
2. შედი [railway.app](https://railway.app)-ზე → **New Project** → **Deploy from GitHub repo** → აირჩიე ეს repo.
3. Railway თვითონ აღმოაჩენს Node-ს და ააშენებს. დაელოდე პირველ deploy-ს.
4. **Volume-ის მიმაგრება (აუცილებელი):**
   - სერვისის გვერდზე → **Settings** (ან მარჯვენა ღილაკი სერვისზე) → **Volumes** → **New Volume**
   - **Mount path:** `/data`
5. **ცვლადების დამატება:** სერვისი → **Variables** → დაამატე:
   ```
   NODE_ENV   = production
   JWT_SECRET = <გრძელი შემთხვევითი სტრიქონი>
   DATA_DIR   = /data
   UPLOADS_DIR = /data/uploads
   ```
   `JWT_SECRET`-ის გენერაცია ლოკალურად:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   > `PORT`-ს **ნუ** დაამატებ — Railway თვითონ აწვდის.
6. Railway თავისით გადატვირთავს. პირველ გაშვებაზე ბაზა **ავტომატურად შეივსება** დემო მენიუთი
   (ხელით `seed` არ გჭირდება). მომდევნო deploy-ები არსებულ მონაცემებს **არ შლის**.
7. **დომეინი:** სერვისი → **Settings → Networking → Generate Domain** (უფასო `*.up.railway.app`),
   ან **Custom Domain** → ჩაწერე `otsy.ge` და დაამატე მითითებული CNAME ჩანაწერი დომეინის პანელში.
   SSL (HTTPS) ავტომატურია.

### რატომ არ იკარგება მონაცემები ახლა
აპი ბაზასა (`otsy.db`) და ატვირთულ ფოტოებს `DATA_DIR`/`UPLOADS_DIR`-ში ინახავs — ანუ `/data`
volume-ზე, რომელიც deploy-ებს შორის გადარჩება. თუ ამ ცvლადებს არ დააყენებ, აპი დროებით
საქაღალდეს გამოიყენებs და მონაცემები წაიშlება — ამიტომ ნაბიჯი 4 და 5 აუცილებელია.

---


დააკოპირე `.env.example` → `.env` და შეავსე:

```bash
cp .env.example .env
```

`.env` ფაილში აუცილებლად შეცვალე:
```
NODE_ENV=production
JWT_SECRET=<გრძელი შემთხვევითი სტრიქონი>
```

`JWT_SECRET`-ის გენერაცია:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 2. ბაზის ინიციალიზაცია (მხოლოდ პირველად)
```bash
npm run seed
```

### 3. სერვერის მუდმივი გაშვება (PM2 რეკომენდებულია)
```bash
npm install -g pm2
pm2 start server/index.js --name otsy
pm2 save
pm2 startup        # სერვერის გადატვირთვის შემდეგ ავტომატური აშვება
```

### 4. დომეინი + HTTPS (Nginx reverse proxy)
რეკომენდებული წყობა: Nginx ადგას წინ, ამისამართებს Node-ზე, და უზრუნველყოფს SSL-ს (Let's Encrypt).

`/etc/nginx/sites-available/otsy`:
```nginx
server {
    server_name otsy.ge www.otsy.ge;   # შენი დომეინი

    client_max_body_size 8M;            # ფოტოს ატვირთვისთვის

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/otsy /etc/nginx/sites-enabled/
sudo certbot --nginx -d otsy.ge -d www.otsy.ge   # უფასო SSL
sudo systemctl reload nginx
```

ამის შემდეგ საიტი ხელმისაწვდომია `https://otsy.ge`-ზე.

---

## 💾 მონაცემები და სარეზერვო ასლი

- ბაზა ინახება ერთ ფაილში: **`data/otsy.db`** (Railway-ზე: `/data/otsy.db`)
- ატვირთული ფოტოები: **`public/uploads/`** (Railway-ზე: `/data/uploads/`)

ლოკალურად სარეზერვო ასლისთვის უბრალოდ დააკოპირე ეს ორი:
```bash
cp data/otsy.db ~/backup/otsy-$(date +%F).db
tar czf ~/backup/uploads-$(date +%F).tgz public/uploads
```
Railway-ზე იგივე ფაილები `/data`-შია — ასლის გადასაღებად გამოიყენე Railway CLI
(`railway run`) ან volume-ის snapshot.

---

## 📁 პროექტის სტრუქტურა
```
otsy/
├─ server/
│  ├─ index.js      # Express სერვერი + უსაფრთხოება
│  ├─ db.js         # SQLite ბაზა + სქემა
│  ├─ auth.js       # login / JWT / bcrypt
│  ├─ routes.js     # API (public + admin)
│  └─ seed.js       # დემო მენიუ + admin user
├─ public/
│  ├─ index.html    # საჯარო საიტი
│  ├─ css/ js/      # frontend
│  ├─ admin/        # მართვის პანელი
│  └─ uploads/      # ატვირთული ფოტოები
├─ data/            # SQLite ფაილი (ავტომატურად იქმნება)
├─ .env.example
└─ package.json
```

---

## 🔐 უსაფრთხოების შენიშვნები
- პაროლები ინახება დაშიფრულად (bcrypt) — ღია ტექსტში არასდროს.
- admin სესია httpOnly cookie-ში — JavaScript-ით მოპარვა შეუძლებელია.
- login-ზე rate-limit (15 წთ-ში 20 მცდელობა) — brute-force დაცვა.
- Content-Security-Policy და სხვა დამცავი header-ები ჩართულია.
- ფოტო მხოლოდ jpg/png/webp/avif, მაქს. 6MB.

> production-ში აუცილებლად: `NODE_ENV=production`, ძლიერი `JWT_SECRET`, HTTPS.
