import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8 text-center">
        <h1 className="text-4xl font-bold">GOBOP</h1>
        <p className="text-muted-foreground">
          내 달력을 공유하고 약속을 받아보세요
        </p>
        <div className="space-y-4 pt-8">
          <Link
            href="/login"
            className="block w-full px-4 py-3 bg-foreground text-background rounded-lg font-medium hover:opacity-90 transition"
          >
            로그인
          </Link>
          <Link
            href="/register"
            className="block w-full px-4 py-3 border border-foreground rounded-lg font-medium hover:bg-foreground/5 transition"
          >
            회원가입
          </Link>
        </div>
      </div>
    </div>
  );
}




