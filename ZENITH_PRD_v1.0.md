# ZENITH --- Product Requirements Document (PRD)

**Dokumen:** Product Requirements Document\
**Versi:** 1.0\
**Status:** Final --- Product Foundation\
**Tanggal:** 2 Desember 2026\
**Platform:** Responsive Web Application\
**Akses:** Private, single-user\
**Pemilik Produk:** Personal use

------------------------------------------------------------------------

## 1. Product Overview

### 1.1 Nama Produk

**ZENITH**

### 1.2 Deskripsi

ZENITH adalah personal growth and life management system berbasis web
yang menyatukan pengelolaan waktu, pembelajaran, kebiasaan, kesehatan
fisik, bacaan, jurnal, dan evaluasi perkembangan dalam satu tempat.

ZENITH dirancang sebagai sistem pribadi untuk membantu pengguna mengubah
tujuan jangka panjang menjadi aktivitas yang terencana, tercatat, dan
dapat dievaluasi.

### 1.3 Product Vision

> A personal system to organize time, cultivate knowledge, build
> discipline, and measure meaningful growth.

### 1.4 Product Principles

1.  **Intentionality:** setiap fitur harus membantu pengguna mengambil
    tindakan yang bermakna.
2.  **Clarity:** informasi penting mudah ditemukan dan dipahami.
3.  **Consistency over perfection:** sistem mendorong konsistensi, bukan
    perfeksionisme.
4.  **Connected experience:** aktivitas yang dicatat pada satu modul
    dapat memperkaya ringkasan modul lain.
5.  **Privacy by design:** data pribadi hanya dapat diakses oleh pemilik
    akun.
6.  **Evidence-based reflection:** evaluasi perkembangan didukung
    catatan dan data, bukan sekadar impresi.

------------------------------------------------------------------------

## 2. Problem Statement

Aktivitas pengembangan diri sering tersebar di berbagai aplikasi dan
media: jadwal berada di kalender, target di notes, progres belajar di
spreadsheet, daftar bacaan di aplikasi lain, dan refleksi di jurnal
pribadi.

Kondisi tersebut menimbulkan beberapa masalah:

-   Pengguna tidak memiliki gambaran menyeluruh tentang aktivitas dan
    perkembangannya.
-   Tujuan jangka panjang sulit diterjemahkan menjadi tindakan harian.
-   Progres belajar, membaca, olahraga, dan kebiasaan tidak tercatat
    secara konsisten.
-   Evaluasi mingguan dan bulanan membutuhkan pengumpulan data manual.
-   Informasi dan catatan pribadi tersebar sehingga sulit ditinjau
    kembali.

ZENITH menyelesaikan masalah tersebut melalui satu aplikasi terpadu
dengan dashboard sebagai pusat kendali.

------------------------------------------------------------------------

## 3. Goals and Success Metrics

### 3.1 Product Goals

-   Menyediakan pusat pengelolaan aktivitas harian dan mingguan.
-   Menyusun pembelajaran berdasarkan bidang, jalur, topik, dan sesi
    belajar.
-   Mencatat kebiasaan serta target pribadi.
-   Mengelola bacaan dan perkembangan membaca.
-   Mencatat aktivitas olahraga dan kebugaran.
-   Menyimpan jurnal, ide, dan pengetahuan.
-   Menyajikan laporan perkembangan mingguan dan bulanan.
-   Mengintegrasikan waktu ibadah ke dalam perencanaan harian.

### 3.2 Initial Success Metrics

Target berikut merupakan konfigurasi awal dan dapat diubah oleh
pengguna.

  Metric                            Initial Target
  --------------------------- --------------------
  Daily plan completion                      ≥ 80%
  Weekly review                  1 kali per minggu
  Reading                         2 buku per bulan
  Writing / journal entries     10 entri per bulan
  Exercise                       12 sesi per bulan
  Structured learning            20 sesi per bulan

ZENITH tidak boleh memperlakukan target sebagai ukuran nilai diri
pengguna. Metrik digunakan sebagai alat evaluasi dan penyesuaian.

------------------------------------------------------------------------

## 4. Target User and Access Model

### 4.1 Target User

ZENITH pada versi awal digunakan oleh satu pengguna untuk mengelola
kehidupan pribadi, pembelajaran, dan pengembangan diri.

### 4.2 Access Model

-   Aplikasi bersifat private.
-   Pengguna wajib login.
-   Tidak tersedia registrasi publik.
-   Semua data dimiliki oleh akun pengguna.
-   Setiap query dan operasi data harus dibatasi berdasarkan identitas
    pengguna.
-   Administrator platform tidak menjadi bagian dari pengalaman produk
    sehari-hari.

### 4.3 Platform

-   Responsive desktop, tablet, dan mobile.
-   Desktop menjadi ruang kerja yang nyaman untuk perencanaan dan
    analisis.
-   Mobile mendukung pencatatan cepat, pengecekan jadwal, habit
    tracking, dan jurnal.

------------------------------------------------------------------------

## 5. Product Scope

ZENITH mencakup delapan modul utama.

### 5.1 Command Center

**Purpose:** memberikan gambaran singkat tentang kondisi dan prioritas
hari ini.

**Functional Requirements:**

-   Menampilkan tanggal dan sapaan kontekstual.
-   Menampilkan ringkasan agenda hari ini.
-   Menampilkan prioritas utama.
-   Menampilkan progres target harian.
-   Menampilkan habit yang perlu dicatat.
-   Menampilkan jadwal waktu ibadah.
-   Menampilkan aktivitas berikutnya.
-   Menyediakan akses cepat untuk mencatat aktivitas, sesi belajar,
    olahraga, dan jurnal.

**Acceptance Criteria:**

-   Pengguna dapat memahami agenda hari ini dari satu halaman.
-   Perubahan data pada modul lain tercermin pada ringkasan dashboard.
-   Aktivitas yang telah selesai memiliki status yang jelas.
-   Tampilan tetap dapat digunakan pada layar mobile.

### 5.2 Schedule Management

**Purpose:** mengelola waktu dan aktivitas.

**Functional Requirements:**

-   Membuat, melihat, mengubah, dan menghapus aktivitas.
-   Mendukung tampilan harian dan mingguan.
-   Mendukung kategori aktivitas.
-   Mendukung waktu mulai dan selesai.
-   Mendukung status planned, completed, skipped, dan rescheduled.
-   Mendukung aktivitas berulang.
-   Mendukung catatan dan prioritas.
-   Menampilkan waktu ibadah sebagai bagian dari agenda.
-   Memungkinkan aktivitas ditautkan ke modul lain jika relevan.

**Acceptance Criteria:**

-   Pengguna dapat membuat aktivitas dengan tanggal dan waktu.
-   Aktivitas dapat diubah tanpa membuat duplikasi.
-   Aktivitas berulang menghasilkan jadwal sesuai aturan pengulangan.
-   Perubahan zona waktu tidak menggeser data historis secara keliru.

### 5.3 Learning Academy

**Purpose:** mengelola pembelajaran terstruktur.

**Initial Learning Subjects:**

-   Data Science
-   Mathematics
-   Statistics
-   Programming
-   World History
-   Psychology
-   Philosophy
-   Economics
-   Politics & Geopolitics
-   Science & Technology
-   English

**Functional Requirements:**

-   Membuat dan mengelola subject.
-   Membuat learning path untuk setiap subject.
-   Membuat topik dan subtopik.
-   Mencatat study session.
-   Mencatat durasi belajar.
-   Menambahkan ringkasan, hasil belajar, dan catatan.
-   Mengatur status topik: not started, in progress, completed.
-   Menampilkan progres berdasarkan subject dan learning path.

**Acceptance Criteria:**

-   Pengguna dapat mencatat sesi belajar yang terkait dengan subject.
-   Durasi sesi dapat dihitung dalam laporan.
-   Progres topik dan learning path dapat ditinjau.
-   Catatan sesi dapat dibuka kembali.

### 5.4 Personal Library

**Purpose:** mengelola buku dan aktivitas membaca.

**Functional Requirements:**

-   Menambahkan informasi buku: judul, penulis, kategori, deskripsi, dan
    sampul opsional.
-   Mengelola status: want to read, reading, completed, paused, dan
    abandoned.
-   Mencatat progres halaman.
-   Mencatat reading session.
-   Menyimpan review, kutipan, dan catatan buku.
-   Menampilkan riwayat buku yang telah selesai.
-   Menghitung statistik membaca.

**Acceptance Criteria:**

-   Pengguna dapat memperbarui halaman terakhir yang dibaca.
-   Progres membaca dapat ditampilkan sebagai persentase jika total
    halaman tersedia.
-   Buku yang selesai masuk ke riwayat completed.
-   Catatan dan kutipan terhubung ke buku yang sesuai.

### 5.5 Habit & Discipline

**Purpose:** membangun konsistensi melalui pencatatan kebiasaan.

**Functional Requirements:**

-   Membuat dan mengubah habit.
-   Menentukan frekuensi atau target habit.
-   Mendukung habit harian dan hari tertentu.
-   Mencatat status habit per tanggal.
-   Mendukung nilai numerik untuk habit yang terukur.
-   Menampilkan kalender konsistensi dan streak.
-   Menyediakan ringkasan mingguan dan bulanan.

**Acceptance Criteria:**

-   Satu habit hanya memiliki satu catatan utama per tanggal, kecuali
    tipe habit memang mendukung beberapa entri.
-   Pengguna dapat mengoreksi catatan sebelumnya.
-   Streak dihitung berdasarkan aturan frekuensi habit, bukan asumsi
    bahwa semua habit wajib dilakukan setiap hari.
-   Habit yang diarsipkan tetap memiliki histori.

### 5.6 Physical Development

**Purpose:** mencatat perkembangan aktivitas fisik.

**Functional Requirements:**

-   Mencatat aktivitas lari.
-   Mencatat latihan kekuatan atau workout.
-   Menyimpan tanggal, durasi, jenis aktivitas, dan catatan.
-   Untuk lari: menyimpan jarak, durasi, pace, dan opsional elevasi.
-   Untuk workout: menyimpan jenis latihan, durasi, dan detail
    set/repetisi/beban bila diperlukan.
-   Menampilkan riwayat dan ringkasan aktivitas.

**Acceptance Criteria:**

-   Pengguna dapat menyimpan aktivitas tanpa harus mengisi seluruh
    metrik opsional.
-   Pace dapat dihitung dari jarak dan durasi jika keduanya tersedia.
-   Data historis tetap tersedia untuk perbandingan.

### 5.7 Knowledge Journal

**Purpose:** menyimpan refleksi, ide, dan pengetahuan.

**Functional Requirements:**

-   Membuat, mengedit, mengarsipkan, dan menghapus entri.
-   Mendukung tipe entri: daily reflection, knowledge note, idea,
    learning note, dan free writing.
-   Mendukung judul, isi, tanggal, dan tag.
-   Mendukung pencarian dan filter.
-   Menghubungkan catatan dengan subject, buku, atau sesi belajar bila
    relevan.

**Acceptance Criteria:**

-   Pengguna dapat menemukan entri berdasarkan kata kunci dan tag.
-   Entri menyimpan waktu pembuatan dan pembaruan.
-   Konten jurnal tidak dapat diakses oleh pengguna lain.

### 5.8 Analytics & Insights

**Purpose:** menyajikan gambaran perkembangan dari data yang tercatat.

**Functional Requirements:**

-   Ringkasan aktivitas harian, mingguan, dan bulanan.
-   Total waktu belajar berdasarkan subject.
-   Jumlah sesi belajar.
-   Progres membaca dan buku selesai.
-   Konsistensi habit.
-   Jumlah dan durasi aktivitas fisik.
-   Jumlah tulisan atau entri jurnal.
-   Weekly review dan monthly review.
-   Perbandingan periode sebelumnya jika data mencukupi.

**Acceptance Criteria:**

-   Grafik hanya menampilkan data yang benar-benar tercatat.
-   Periode analisis memiliki batas tanggal yang jelas.
-   Data kosong ditampilkan sebagai empty state, bukan angka yang
    menyesatkan.
-   Perhitungan analytics menggunakan sumber data modul terkait.

------------------------------------------------------------------------

## 6. Prayer Time Integration

### 6.1 Purpose

Mengintegrasikan waktu ibadah ke dalam perencanaan harian agar pengguna
dapat melihat jadwal salat bersama agenda lainnya.

### 6.2 Functional Requirements

-   Menyediakan pengaturan lokasi.
-   Menyediakan metode perhitungan waktu salat.
-   Menampilkan waktu Subuh, Zuhur, Asar, Magrib, dan Isya.
-   Menampilkan waktu salat berikutnya.
-   Menampilkan jadwal salat pada Command Center dan Schedule.
-   Memungkinkan pengaturan pengingat secara opsional.
-   Menyimpan preferensi metode perhitungan dan zona waktu.

### 6.3 Important Constraints

-   Waktu salat harus berasal dari sumber atau metode perhitungan yang
    dapat dikonfigurasi.
-   Lokasi tidak boleh ditebak secara diam-diam.
-   Pengguna dapat mengatur lokasi secara manual.
-   Waktu salat adalah data jadwal, bukan aktivitas yang otomatis
    dianggap selesai.
-   Jika layanan eksternal gagal, aplikasi harus memberi status bahwa
    data belum diperbarui.

------------------------------------------------------------------------

## 7. Core User Flows

### 7.1 Daily Planning

1.  Pengguna login.
2.  Command Center menampilkan tanggal, agenda, waktu ibadah, dan
    target.
3.  Pengguna membuka Schedule.
4.  Pengguna membuat atau menyesuaikan aktivitas.
5.  Aktivitas tersimpan dan muncul di dashboard.

### 7.2 Study Session

1.  Pengguna membuka Learning Academy.
2.  Pengguna memilih subject dan topik.
3.  Pengguna memulai atau membuat study session.
4.  Pengguna mencatat durasi dan hasil belajar.
5.  Sistem memperbarui histori dan analytics.

### 7.3 Habit Tracking

1.  Pengguna membuka Habit & Discipline.
2.  Sistem menampilkan habit yang dijadwalkan hari itu.
3.  Pengguna mencatat completion atau nilai.
4.  Sistem memperbarui kalender konsistensi dan ringkasan.

### 7.4 Weekly Review

1.  Pengguna membuka Analytics.
2.  Sistem menampilkan ringkasan aktivitas satu minggu.
3.  Pengguna meninjau pencapaian dan aktivitas yang belum terlaksana.
4.  Pengguna menulis refleksi.
5.  Review disimpan sebagai histori evaluasi.

------------------------------------------------------------------------

## 8. Non-Functional Requirements

### 8.1 Security and Privacy

-   Wajib menggunakan authentication.
-   Database menggunakan Row Level Security (RLS).
-   Semua tabel data personal memiliki kebijakan kepemilikan pengguna.
-   Secret dan API keys tidak boleh dikirim ke client.
-   Validasi input dilakukan pada sisi server.
-   Data sensitif tidak boleh dicatat ke log aplikasi secara tidak
    perlu.
-   Aplikasi menggunakan HTTPS pada deployment.

### 8.2 Performance

-   Halaman utama harus memprioritaskan konten penting.
-   Query dashboard dibatasi pada rentang data yang diperlukan.
-   Daftar panjang menggunakan pagination atau mekanisme pemuatan
    bertahap.
-   Grafik dan komponen berat dimuat sesuai kebutuhan.
-   Hindari request berulang yang tidak diperlukan.

### 8.3 Reliability

-   Kegagalan layanan eksternal tidak boleh menghilangkan data pengguna.
-   Form menyediakan feedback saat penyimpanan berhasil atau gagal.
-   Operasi penting memiliki validasi dan penanganan error.
-   Backup database mengikuti kemampuan dan kebijakan penyedia layanan.

### 8.4 Accessibility and Responsive Design

-   Navigasi dapat digunakan dengan keyboard.
-   Kontras teks memadai.
-   Form memiliki label yang jelas.
-   Layout mendukung desktop, tablet, dan mobile.
-   Informasi tidak hanya dibedakan menggunakan warna.

### 8.5 Maintainability

-   Modul dipisahkan berdasarkan domain.
-   Komponen UI reusable.
-   Validasi data menggunakan schema yang konsisten.
-   Business logic tidak dicampur dengan presentational components.
-   Database migration disimpan dalam version control.

------------------------------------------------------------------------

## 9. Information Architecture

Navigasi utama:

``` text
ZENITH
├── Command Center
├── Schedule
├── Learning Academy
│   ├── Subjects
│   ├── Learning Paths
│   ├── Topics
│   └── Study Sessions
├── Personal Library
│   ├── Bookshelf
│   ├── Reading Sessions
│   └── Notes & Highlights
├── Habit & Discipline
│   ├── Habits
│   ├── Daily Logs
│   └── Goals
├── Physical Development
│   ├── Running
│   ├── Workouts
│   └── Activity History
├── Knowledge Journal
│   ├── Daily Reflection
│   ├── Knowledge Notes
│   └── Ideas
├── Analytics & Insights
│   ├── Weekly Report
│   └── Monthly Report
└── Settings
    ├── Profile
    ├── Preferences
    ├── Prayer Settings
    └── Data & Privacy
```

------------------------------------------------------------------------

## 10. Technical Architecture

### 10.1 Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                Next.js (App Router)    Web application

  Language                TypeScript              Type safety

  Styling                 Tailwind CSS            Responsive styling

  UI primitives           Accessible component    Consistent interface
                          library                 components

  Backend                 Next.js Server Actions  Server-side operations
                          / Route Handlers        

  Database                Supabase PostgreSQL     Persistent relational
                                                  data

  Authentication          Supabase Auth           Private user access

  File storage            Supabase Storage        Book covers and user
                                                  attachments

  Charts                  Recharts                Analytics visualization

  Validation              Zod                     Input and data
                                                  validation

  Deployment              Vercel                  Application hosting
  -----------------------------------------------------------------------

### 10.2 Architecture Principles

-   Use a modular monolith for the initial version.
-   Keep one Next.js application and one PostgreSQL database.
-   Separate domain logic by product module.
-   Use server-side operations for privileged data access.
-   Use Supabase RLS as a database-level privacy boundary.
-   Keep external integrations behind service adapters.
-   Avoid microservices until there is a demonstrated need.

### 10.3 High-Level System Diagram

``` mermaid
flowchart TD
    USER[User]
    WEB[Responsive Next.js Application]
    AUTH[Supabase Auth]
    SERVER[Server Actions / Route Handlers]
    DB[(Supabase PostgreSQL)]
    STORAGE[Supabase Storage]
    PRAYER[Prayer Time Provider]
    ANALYTICS[Analytics Queries]

    USER --> WEB
    WEB --> AUTH
    WEB --> SERVER
    SERVER --> DB
    SERVER --> STORAGE
    SERVER --> PRAYER
    DB --> ANALYTICS
    ANALYTICS --> SERVER
    SERVER --> WEB
```

------------------------------------------------------------------------

## 11. Data Model --- Initial Entity Inventory

The detailed SQL schema and ERD are maintained as a separate technical
design artifact. The following entities define the initial domain
boundaries.

  Domain     Entity / Table          Purpose
  ---------- ----------------------- --------------------------------------
  Identity   `profiles`              User profile
  Identity   `user_settings`         Preferences and timezone
  Schedule   `activities`            Scheduled activities
  Schedule   `activity_categories`   Activity classification
  Schedule   `recurrence_rules`      Repeating schedule rules
  Learning   `learning_subjects`     Learning areas
  Learning   `learning_paths`        Structured learning plans
  Learning   `learning_topics`       Topics within a path
  Learning   `study_sessions`        Actual study activity
  Library    `books`                 Personal book collection
  Library    `reading_sessions`      Reading history
  Library    `book_notes`            Highlights and book notes
  Habits     `habits`                Habit definitions
  Habits     `habit_logs`            Daily habit records
  Goals      `goals`                 Personal goals and targets
  Physical   `running_sessions`      Running records
  Physical   `workout_sessions`      Workout records
  Journal    `journal_entries`       Personal journal entries
  Journal    `knowledge_notes`       Structured knowledge notes
  Journal    `tags`                  Reusable labels
  Journal    `journal_entry_tags`    Many-to-many tag relation
  Review     `weekly_reviews`        Weekly reflections
  Review     `monthly_reviews`       Monthly reflections
  Prayer     `prayer_preferences`    Location and calculation preferences
  Prayer     `prayer_time_cache`     Cached prayer schedules

### 11.1 Data Design Rules

-   Use UUID primary keys for application entities.
-   Include `user_id` on user-owned records.
-   Use `created_at` and `updated_at` timestamps where appropriate.
-   Store timestamps in UTC where suitable and retain the user's IANA
    timezone in settings.
-   Use `date` for date-only records such as habit logs.
-   Use foreign keys to preserve referential integrity.
-   Define deletion behavior deliberately; avoid cascading deletion of
    unrelated personal history.
-   Add indexes for common filters such as `user_id`, date, status, and
    foreign keys.
-   Enable and test RLS for every user-owned table.

------------------------------------------------------------------------

## 12. Visual and Interaction Direction

### 12.1 Design Direction: Editorial

ZENITH uses an editorial visual language: calm, structured, refined, and
content-focused.

### 12.2 Visual Principles

-   Warm ivory or off-white as the primary canvas.
-   Deep navy for strong hierarchy and navigation.
-   Muted gold or burgundy as restrained accent colors.
-   Serif typography for prominent headings.
-   Sans-serif typography for controls, labels, and body UI.
-   Generous whitespace and deliberate grid composition.
-   Thin borders and subtle shadows.
-   Clear hierarchy between overview, data, and actions.
-   Motion should be subtle and functional.

### 12.3 Avoid

-   Excessive gradients.
-   Decorative charts without useful information.
-   Too many cards with identical visual weight.
-   Excessive rounded containers.
-   Emoji as the primary icon system.
-   Generic dashboard templates.
-   Animations that slow down routine interactions.

------------------------------------------------------------------------

## 13. Release Strategy

All eight modules are included in the product scope and designed as one
connected system. Implementation will be phased to reduce risk and allow
validation.

### Phase 1 --- Foundation

-   Next.js project setup.
-   Design tokens and layout system.
-   Supabase project and database foundation.
-   Authentication and RLS.
-   Profile and settings.
-   Navigation and responsive shell.

### Phase 2 --- Daily Core

-   Command Center.
-   Schedule Management.
-   Prayer time integration.
-   Basic goals and daily priorities.

### Phase 3 --- Growth Modules

-   Learning Academy.
-   Personal Library.
-   Habit & Discipline.
-   Physical Development.
-   Knowledge Journal.

### Phase 4 --- Insights and Refinement

-   Analytics & Insights.
-   Weekly and monthly reviews.
-   Export personal data.
-   Performance and accessibility improvements.
-   Error handling and security review.

**Release principle:** all modules are part of the planned product, but
a module should be released only when its core flow, data validation,
privacy rules, and responsive behavior are ready.

------------------------------------------------------------------------

## 14. Out of Scope for Initial Release

The following are not required for the initial private version:

-   Multi-user collaboration.
-   Public profiles or social feeds.
-   Community features.
-   Public sharing of journals.
-   AI-generated life advice or automated coaching.
-   Native iOS or Android applications.
-   Complex wearable integrations.
-   Multi-tenant organization management.

These may be reconsidered after the private product is stable and the
core workflows have been validated.

------------------------------------------------------------------------

## 15. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                    Impact                  Mitigation
  ----------------------- ----------------------- -----------------------
  Scope is too broad      Delayed release         Implement in phases
                                                  while preserving full
                                                  product architecture

  Too much manual data    Low adoption            Quick-add flows,
  entry                                           defaults, and reusable
                                                  templates

  Inconsistent records    Incorrect analytics     Validation, clear data
                                                  rules, and editable
                                                  history

  External prayer service Missing schedule data   Cache results and show
  unavailable                                     last update status

  Privacy                 Exposure of personal    RLS tests, server-side
  misconfiguration        data                    validation, and
                                                  security review

  Dashboard overload      Difficult daily use     Prioritize today's
                                                  actions and
                                                  progressively reveal
                                                  detail
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 16. Definition of Done

A feature is considered complete when:

1.  Its primary user flow works end to end.
2.  Input is validated on the server.
3.  Data is persisted correctly.
4.  Access is restricted by authentication and RLS.
5.  Loading, empty, success, and error states are handled.
6.  Responsive layouts work on desktop and mobile.
7.  Core interactions are keyboard accessible.
8.  Relevant tests pass.
9.  Documentation and database migrations are updated.

------------------------------------------------------------------------

## 17. Product Decisions --- Locked

  Decision            Final Choice
  ------------------- --------------------------------
  Product name        ZENITH
  Visual direction    Editorial
  Scope               Complete --- all eight modules
  Access              Private, single-user
  Device strategy     Responsive
  Data storage        Cloud
  Prayer time         Integrated
  Architecture        Modular monolith
  Frontend            Next.js + TypeScript
  Database and auth   Supabase + PostgreSQL
  Deployment          Vercel

------------------------------------------------------------------------

## 18. Next Technical Deliverables

The next engineering documents should be produced in this order:

1.  **Database Design:** detailed ERD, table columns, constraints,
    indexes, and relationships.
2.  **SQL Migrations:** PostgreSQL schema, RLS policies, and seed data.
3.  **Application Structure:** Next.js folder structure and module
    boundaries.
4.  **Design System:** color tokens, typography, spacing, components,
    and responsive rules.
5.  **Implementation Backlog:** epics, user stories, acceptance
    criteria, and development sequence.

------------------------------------------------------------------------

**End of PRD --- ZENITH v1.0**
