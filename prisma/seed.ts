import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // 샘플 유저 생성
  const passwordHash = await bcrypt.hash('password123', 10);
  
  const user = await prisma.user.upsert({
    where: { email: 'demo@gobop.com' },
    update: {},
    create: {
      email: 'demo@gobop.com',
      passwordHash,
      handle: 'demo',
      displayName: '데모 사용자',
      bio: 'GOBOP 데모 계정입니다.',
      showBookerName: true,
      privacyMode: false,
    },
  });

  console.log('Seed 완료:', user);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });




