import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/** 种子数据：演示账号 + 6 条灵感卡片 */
async function main() {
  const demo = await prisma.user.upsert({
    where: { username: "demo" },
    update: {},
    create: {
      username: "demo",
      passwordHash: bcrypt.hashSync("demo123456", 10),
    },
  });

  const count = await prisma.inspiration.count({ where: { userId: demo.id } });
  if (count > 0) {
    console.log("种子数据已存在，跳过");
    return;
  }

  await prisma.inspiration.createMany({
    data: [
      {
        userId: demo.id,
        title: "秋天的第一条推文",
        content: "秋天来了，风把夏天的噪音都吹走了，剩下的都是清爽的念头。",
        tag: "文案",
      },
      {
        userId: demo.id,
        title: "咖啡店品牌slogan备选",
        content: "一杯咖啡的时间，把生活调成自己的浓度。",
        tag: "文案",
      },
      {
        userId: demo.id,
        title: "校园vlog选题",
        content: "拍一期「图书馆的清晨五点半」，记录考研人的一天，配舒缓BGM。",
        tag: "选题",
      },
      {
        userId: demo.id,
        title: "读书博主开场金句",
        content: "这本书我劝你深夜别翻开，因为你会一口气读到天亮。",
        tag: "金句",
      },
      {
        userId: demo.id,
        title: "环保主题海报文案",
        content: "地球不需要我们拯救，需要被拯救的从来是我们自己。",
        tag: "文案",
      },
      {
        userId: demo.id,
        title: "社团招新口号",
        content: "在这里，把兴趣变成作品，把同学变成战友。",
        tag: "选题",
      },
    ],
  });
  console.log("已写入演示账号 demo / demo123456 与 6 条种子灵感");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
