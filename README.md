# GOBOP - 달력 공유 및 약속 요청 서비스

GOBOP은 내 달력을 공유하고 다른 사람들이 약속을 요청할 수 있는 모바일 우선 웹 애플리케이션입니다.

## 주요 기능

- **공개 달력 페이지**: 사용자의 달력을 링크로 공유하여 로그인 없이 약속 요청 가능
- **달력 편집**: 날짜별로 OPEN/CLOSE 상태 설정 및 시간 슬롯(1시간 단위) 관리
- **약속 요청 관리**: 들어온 요청을 확인하고 수락/거절
- **프라이버시 설정**: 예약자 이름 표시 여부 및 프라이버시 모드 설정
- **다크모드 지원**: 시스템 설정에 따른 자동 다크모드

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: TailwindCSS
- **Database**: SQLite (개발) + Prisma ORM
- **Authentication**: NextAuth.js (Credentials Provider)
- **UI Components**: 커스텀 컴포넌트 (shadcn/ui 스타일)

## 프로젝트 구조

```
gobop-sns/
├── app/                    # Next.js App Router
│   ├── api/               # API 라우트
│   │   ├── auth/          # 인증 API
│   │   ├── public/        # 공개 API (달력 조회, 요청 생성)
│   │   └── dashboard/     # 대시보드 API (인증 필요)
│   ├── dashboard/          # 대시보드 페이지
│   ├── login/             # 로그인 페이지
│   ├── register/          # 회원가입 페이지
│   └── u/[handle]/        # 공개 달력 페이지
├── components/             # React 컴포넌트
│   ├── calendar.tsx       # 달력 컴포넌트
│   ├── slot-list.tsx      # 시간 슬롯 리스트
│   ├── request-form.tsx   # 요청 폼
│   ├── dashboard-*.tsx    # 대시보드 관련 컴포넌트
│   └── ui/                # UI 컴포넌트
├── lib/                    # 유틸리티 및 설정
│   ├── prisma.ts          # Prisma 클라이언트
│   ├── auth.ts            # NextAuth 설정
│   └── utils.ts           # 유틸리티 함수
├── prisma/                 # Prisma 스키마 및 마이그레이션
│   ├── schema.prisma      # 데이터베이스 스키마
│   └── seed.ts            # 시드 데이터
└── types/                  # TypeScript 타입 정의
```

## 설치 및 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env` 파일을 생성하고 다음 내용을 추가하세요:

```env
# Database
DATABASE_URL="file:./dev.db"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here-change-in-production"
```

**중요**: 프로덕션 환경에서는 `NEXTAUTH_SECRET`을 안전한 랜덤 문자열로 변경하세요.

### 3. 데이터베이스 설정

```bash
# Prisma 클라이언트 생성
npm run db:generate

# 데이터베이스 마이그레이션
npm run db:push

# 시드 데이터 생성 (선택사항)
npm run db:seed
```

시드 데이터는 다음 계정을 생성합니다:
- 이메일: `demo@gobop.com`
- 비밀번호: `password123`
- 핸들: `demo`

### 4. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열어 확인하세요.

## 사용 방법

### 1. 회원가입 및 로그인

1. `/register`에서 계정을 생성합니다.
2. 핸들은 URL에 사용되므로 소문자, 숫자, 하이픈만 사용 가능합니다.
3. 로그인 후 `/dashboard`로 이동합니다.

### 2. 달력 편집

1. 대시보드의 "달력 편집" 탭에서 월을 선택합니다.
2. 날짜를 클릭하여 편집합니다:
   - **열기/닫기 버튼**: 날짜 전체를 OPEN 또는 CLOSE로 설정
   - **시간 슬롯**: 00:00부터 23:00까지 1시간 단위로 슬롯을 열거나 닫을 수 있음
   - **메모**: 각 슬롯에 간단한 메모 추가 가능

### 3. 공개 링크 공유

1. 대시보드의 "설정" 탭에서 공개 링크를 복사합니다.
2. 링크 형식: `http://localhost:3000/u/[handle]`
3. 이 링크를 다른 사람에게 공유하면 로그인 없이 약속 요청을 보낼 수 있습니다.

### 4. 약속 요청 관리

1. 대시보드의 "요청 관리" 탭에서 들어온 요청을 확인합니다.
2. 요청을 수락하면:
   - 해당 슬롯이 예약 확정됩니다.
   - 동일 슬롯의 다른 대기 중인 요청은 자동으로 거절됩니다.
   - 해당 날짜는 CLOSE 상태로 변경됩니다.

### 5. 프라이버시 설정

- **예약자 이름 표시**: 공개 페이지에서 예약된 시간에 예약자 이름을 표시할지 여부
- **프라이버시 모드**: ON이면 공개 페이지에는 예약자 정보가 표시되지 않습니다 (주인에게만 표시)

## API 엔드포인트

### 공개 API (인증 불필요)

- `GET /api/public/[handle]/calendar?month=YYYY-MM` - 달력 데이터 조회
- `POST /api/public/[handle]/request` - 약속 요청 생성

### 대시보드 API (인증 필요)

- `GET /api/dashboard/calendar?month=YYYY-MM` - 내 달력 데이터 조회
- `POST /api/dashboard/day-status` - 날짜 상태 변경
- `POST /api/dashboard/slot` - 시간 슬롯 편집
- `GET /api/dashboard/requests?month=YYYY-MM` - 요청 목록 조회
- `POST /api/dashboard/requests/[id]/accept` - 요청 수락
- `POST /api/dashboard/settings` - 설정 저장

## 데이터 모델

### User
- 사용자 정보 및 설정

### DayStatus
- 날짜별 OPEN/CLOSE 상태
- 아무 설정도 하지 않은 날짜는 레코드가 없음

### TimeSlot
- 시간 슬롯 (1시간 단위, 0-23)
- 각 슬롯의 열림/닫힘 상태 및 메모

### BookingRequest
- 약속 요청 (PENDING/ACCEPTED/REJECTED 상태)

### Booking
- 확정된 예약
- (ownerUserId, date, hour) 유니크 제약

## 배포

### Vercel 배포

1. GitHub에 프로젝트를 푸시합니다.
2. Vercel에 프로젝트를 연결합니다.
3. 환경 변수를 설정합니다:
   - `DATABASE_URL`: 프로덕션 데이터베이스 URL (예: PostgreSQL)
   - `NEXTAUTH_URL`: 배포된 도메인
   - `NEXTAUTH_SECRET`: 안전한 랜덤 문자열
4. Prisma 마이그레이션을 실행합니다.

### 데이터베이스 마이그레이션

프로덕션 환경에서는 SQLite 대신 PostgreSQL 등을 사용하는 것을 권장합니다.

```bash
# Prisma 스키마에서 datasource를 변경
# datasource db {
#   provider = "postgresql"
#   url      = env("DATABASE_URL")
# }

# 마이그레이션 생성 및 적용
npm run db:migrate
```

## 라이선스

MIT

## 기여

이슈 및 풀 리퀘스트를 환영합니다!




