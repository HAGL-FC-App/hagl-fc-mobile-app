import { PrismaClient } from '@prisma/client';

const client = new PrismaClient();

async function ensureTeam(prisma, data) {
  const existing = await prisma.team.findFirst({ where: { name: data.name } });
  if (existing) {
    if (data.isPrimaryClub && !existing.isPrimaryClub) {
      return prisma.team.update({
        where: { id: existing.id },
        data: { isPrimaryClub: true },
      });
    }
    return existing;
  }
  return prisma.team.create({ data });
}

async function seed(prisma) {
  if (process.argv.includes('--empty-only')) {
    if (await prisma.team.findFirst() || await prisma.user.findFirst()) return;
    await prisma.user.create({
      data: {
        fullName: 'HAGL FC',
        email: 'editor@example.invalid',
        status: 'INACTIVE',
        passwordHash: '!',
      },
    });
  }
  console.log('Seeding HAGL FC sample data...');

  // 1. Teams
  const hagl = await ensureTeam(prisma, {
    name: 'Hoàng Anh Gia Lai',
    shortName: 'HAGL',
    description: 'CLB Bóng đá Hoàng Anh Gia Lai — Bản sắc phố Núi Pleiku.',
    isPrimaryClub: true,
  });
  const namDinh = await ensureTeam(prisma, {
    name: 'Thép Xanh Nam Định',
    shortName: 'TXNĐ',
    isPrimaryClub: false,
  });
  const haNoi = await ensureTeam(prisma, {
    name: 'Hà Nội FC',
    shortName: 'HNFC',
    isPrimaryClub: false,
  });
  const binhDuong = await ensureTeam(prisma, {
    name: 'Becamex Bình Dương',
    shortName: 'BBD',
    isPrimaryClub: false,
  });

  // 2. Competition
  let vleague = await prisma.competition.findFirst({
    where: { name: 'LPBank V.League 1', season: '2024/25' },
  });
  if (!vleague) {
    vleague = await prisma.competition.create({
      data: {
        name: 'LPBank V.League 1',
        season: '2024/25',
        currentMatchday: 14,
      },
    });
  }

  // 3. Players (HAGL)
  const haglPlayersData = [
    { fullName: 'Trần Trung Kiên', shirtNumber: 25, position: 'GK', nationality: 'Việt Nam', height: 191, weight: 80, dateOfBirth: new Date('2003-02-09'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%2325+Trung+Kien', biography: 'Thủ môn trẻ tài năng trưởng thành từ Học viện HAGL.' },
    { fullName: 'Nguyễn Văn Lợi', shirtNumber: 1, position: 'GK', nationality: 'Việt Nam', height: 185, weight: 78, dateOfBirth: new Date('1998-05-12'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%231+Van+Loi', biography: 'Thủ môn giàu kinh nghiệm của CLB HAGL.' },
    { fullName: 'Lê Văn Sơn', shirtNumber: 2, position: 'DF', nationality: 'Việt Nam', height: 171, weight: 66, dateOfBirth: new Date('1996-12-20'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%232+Van+Son', biography: 'Hậu vệ phải lên công về thủ bền bỉ.' },
    { fullName: 'Phạm Lý Đức', shirtNumber: 3, position: 'DF', nationality: 'Việt Nam', height: 182, weight: 75, dateOfBirth: new Date('2003-02-14'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%233+Ly+Duc', biography: 'Trung vệ trẻ mạnh mẽ trong các pha tranh chấp.' },
    { fullName: 'Jairo Rodrigues', shirtNumber: 33, position: 'DF', nationality: 'Brazil', height: 190, weight: 84, dateOfBirth: new Date('1992-12-31'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%2333+Jairo', biography: 'Lá chắn không chiến vững chắc của hàng thủ HAGL.' },
    { fullName: 'Phan Du Học', shirtNumber: 66, position: 'DF', nationality: 'Việt Nam', height: 173, weight: 68, dateOfBirth: new Date('2001-11-01'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%2366+Du+Hoc', biography: 'Hậu vệ biên trái tốc độ, hỗ trợ tấn công tốt.' },
    { fullName: 'Dụng Quang Nho', shirtNumber: 86, position: 'DF', nationality: 'Việt Nam', height: 172, weight: 67, dateOfBirth: new Date('2000-01-01'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%2386+Quang+Nho', biography: 'Cầu thủ đa năng thi đấu năng nổ ở hành lang cánh.' },
    { fullName: 'Châu Ngọc Quang', shirtNumber: 8, position: 'MF', nationality: 'Việt Nam', height: 170, weight: 65, dateOfBirth: new Date('1996-02-01'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%238+Ngoc+Quang', biography: 'Nhạc trưởng tuyến giữa với khả năng xâm nhập vòng cấm sắc bén.' },
    { fullName: 'Trần Minh Vương', shirtNumber: 10, position: 'MF', nationality: 'Việt Nam', height: 168, weight: 68, dateOfBirth: new Date('1995-03-28'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%2310+Minh+Vuong', biography: 'Đội trưởng, biểu tượng của lòng trung thành tại sân Pleiku.' },
    { fullName: 'Marciel Silva', shirtNumber: 22, position: 'MF', nationality: 'Brazil', height: 186, weight: 79, dateOfBirth: new Date('1995-03-08'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%2322+Marciel', biography: 'Tiền vệ trung tâm cầm nhịp và sút xa uy lực.' },
    { fullName: 'Trần Bảo Toàn', shirtNumber: 20, position: 'MF', nationality: 'Việt Nam', height: 172, weight: 65, dateOfBirth: new Date('2000-07-14'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%2320+Bao+Toan', biography: 'Cầu thủ chạy cánh giàu kỹ thuật và tốc độ.' },
    { fullName: 'Washington Brandão', shirtNumber: 11, position: 'FW', nationality: 'Brazil', height: 184, weight: 80, dateOfBirth: new Date('1990-08-18'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%2311+Brandao', biography: 'Tiền đạo giàu thể lực, bứt tốc và dứt điểm quyết đoán.' },
    { fullName: 'Nguyễn Quốc Việt', shirtNumber: 19, position: 'FW', nationality: 'Việt Nam', height: 173, weight: 67, dateOfBirth: new Date('2003-05-04'), avatar: 'https://placehold.co/400x480/0F2557/F59E0B.png?text=%2319+Quoc+Viet', biography: 'Tiền đạo trẻ triển vọng của bóng đá Việt Nam.' },
  ];

  const playerMap = new Map();
  for (const p of haglPlayersData) {
    let existing = await prisma.player.findFirst({
      where: { teamId: hagl.id, shirtNumber: p.shirtNumber },
    });
    if (!existing) {
      existing = await prisma.player.create({
        data: { ...p, teamId: hagl.id, status: 'ACTIVE' },
      });
    }
    playerMap.set(p.shirtNumber, existing);
  }

  // 4. Staff (HAGL)
  const staffList = [
    {
      fullName: 'Lê Quang Trãi',
      role: 'Huấn luyện viên trưởng',
      biography: 'HLV trưởng CLB Hoàng Anh Gia Lai tại LPBank V.League 1.',
    },
    {
      fullName: 'Vũ Tiến Thành',
      role: 'Giám đốc Kỹ thuật',
      biography: 'Giám đốc Kỹ thuật phụ trách chuyên môn và Học viện HAGL.',
    },
  ];
  for (const s of staffList) {
    const exists = await prisma.staff.findFirst({
      where: { teamId: hagl.id, fullName: s.fullName },
    });
    if (!exists) {
      await prisma.staff.create({ data: { ...s, teamId: hagl.id } });
    }
  }

  // 5. Matches (1 Finished + Confirmed, 2 Upcoming)
  const finishedMatchExists = await prisma.match.findFirst({
    where: { homeTeamId: hagl.id, awayTeamId: haNoi.id, status: 'FINISHED' },
  });
  const startingNumbers = [25, 2, 33, 3, 66, 10, 8, 22, 20, 11, 19];
  if (!finishedMatchExists) {
    const finishedMatch = await prisma.match.create({
      data: {
        competitionId: vleague.id,
        homeTeamId: hagl.id,
        awayTeamId: haNoi.id,
        kickoffAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        venue: 'SVĐ Pleiku, Gia Lai',
        status: 'FINISHED',
        homeScore: 2,
        awayScore: 1,
        formation: '4-3-3',
        resultConfirmedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
    });

    const subNumbers = [1, 86];
    const lineupData = [
      ...startingNumbers.map((num) => {
        const pl = playerMap.get(num);
        return {
          matchId: finishedMatch.id,
          playerId: pl.id,
          teamId: hagl.id,
          shirtNumber: pl.shirtNumber,
          position: pl.position,
          isStarting: true,
        };
      }),
      ...subNumbers.map((num) => {
        const pl = playerMap.get(num);
        return {
          matchId: finishedMatch.id,
          playerId: pl.id,
          teamId: hagl.id,
          shirtNumber: pl.shirtNumber,
          position: pl.position,
          isStarting: false,
        };
      }),
    ];
    await prisma.matchLineup.createMany({ data: lineupData });

    await prisma.matchEvent.createMany({
      data: [
        {
          matchId: finishedMatch.id,
          teamId: hagl.id,
          playerId: playerMap.get(8).id,
          relatedPlayerId: playerMap.get(10).id,
          eventType: 'GOAL',
          minute: 34,
          description: 'Cú dứt điểm đẹp mắt trong vòng cấm',
        },
        {
          matchId: finishedMatch.id,
          teamId: haNoi.id,
          eventType: 'GOAL',
          minute: 52,
          description: 'Nguyễn Văn Quyết ghi bàn gỡ hòa',
        },
        {
          matchId: finishedMatch.id,
          teamId: hagl.id,
          playerId: playerMap.get(11).id,
          eventType: 'GOAL',
          minute: 78,
          description: 'Pha bứt tốc dứt điểm ấn định tỷ số 2-1',
        },
      ],
    });
  }

  const expectedLineup = startingNumbers.map((shirtNumber) => {
    const player = playerMap.get(shirtNumber);
    return { playerId: player.id, teamId: hagl.id, shirtNumber, position: player.position, isStarting: true };
  });
  const upcoming1 = await prisma.match.findFirst({
    where: { homeTeamId: hagl.id, awayTeamId: namDinh.id, status: 'SCHEDULED' },
  });
  if (!upcoming1) {
    await prisma.match.create({
      data: {
        competitionId: vleague.id,
        homeTeamId: hagl.id,
        awayTeamId: namDinh.id,
        kickoffAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        venue: 'SVĐ Pleiku, Gia Lai',
        status: 'SCHEDULED',
        lineups: { create: expectedLineup },
        formation: '4-3-3',
      },
    });
  }

  const upcoming2 = await prisma.match.findFirst({
    where: { homeTeamId: binhDuong.id, awayTeamId: hagl.id, status: 'SCHEDULED' },
  });
  if (!upcoming2) {
    await prisma.match.create({
      data: {
        competitionId: vleague.id,
        homeTeamId: binhDuong.id,
        awayTeamId: hagl.id,
        kickoffAt: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000),
        venue: 'SVĐ Gò Đậu, Bình Dương',
        status: 'SCHEDULED',
        lineups: { create: expectedLineup },
      },
    });
  }

  // 6. News Categories & News
  const catTeam = await prisma.newsCategory.upsert({
    where: { slug: 'tin-doi-bong' },
    update: {},
    create: { name: 'Tin đội bóng', slug: 'tin-doi-bong' },
  });
  const catClub = await prisma.newsCategory.upsert({
    where: { slug: 'thong-bao-clb' },
    update: {},
    create: { name: 'Thông báo CLB', slug: 'thong-bao-clb' },
  });

  const author =
    (await prisma.user.findFirst({ where: { role: 'ADMIN' } })) ??
    (await prisma.user.findFirst());

  if (author) {
    const sampleNews = [
      {
        categoryId: catTeam.id,
        title: 'HAGL chuẩn bị kỹ lưỡng trước trận đại chiến trên sân Pleiku',
        slug: 'hagl-chuan-bi-ky-luong-truoc-tran-dai-chien-pleiku',
        summary: 'Ban huấn luyện cùng toàn đội tập trung tối đa cho cuộc đối đầu kịch tính tại phố Núi.',
        content:
          'Toàn bộ các cầu thủ Hoàng Anh Gia Lai đều đạt thể trạng tốt và hoàn thành giáo án chiến thuật tại Trung tâm Huấn luyện Hàm Rồng trước vòng đấu tiếp theo tại LPBank V.League 1.',
        thumbnail: 'https://placehold.co/800x450/0F2557/F59E0B.png?text=HAGL+Training+Pleiku',
        status: 'PUBLISHED',
        isFeatured: true,
        publishedAt: new Date(),
        sourceName: 'Trang chủ HAGL FC',
        sourceUrl: 'https://hagl.com.vn',
      },
      {
        categoryId: catClub.id,
        title: 'Lịch thi đấu giai đoạn lượt về LPBank V.League 1 của HAGL',
        slug: 'lich-thi-dau-giai-doan-luot-ve-vleague-1-hagl',
        summary: 'Tổng hợp chi tiết ngày giờ và sân vận động các trận đấu sắp tới của CLB Hoàng Anh Gia Lai.',
        content:
          'Người hâm mộ có thể theo dõi đầy đủ lịch thi đấu, đội hình dự kiến và đặt nhắc lịch trực tiếp trong mục Trận đấu của ứng dụng HAGL Fan Club.',
        thumbnail: 'https://placehold.co/800x450/F59E0B/0F2557.png?text=LPBank+V.League+1',
        status: 'PUBLISHED',
        isFeatured: true,
        publishedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        sourceName: 'VPF Official',
        sourceUrl: 'https://vpf.vn',
      },
      {
        categoryId: catClub.id,
        title: 'Thông báo đặc quyền Hội viên Vàng HAGL Fan Club mùa giải mới',
        slug: 'thong-bao-dac-quyen-hoi-vien-vang-hagl',
        summary: 'Bài viết nháp chờ ban quản trị duyệt và xuất bản trên Admin Portal.',
        content:
          'Hội viên chính thức được ưu đãi 15% khi mua áo đấu chính hãng tại HAGL Store cùng nhiều đặc quyền tại SVĐ Pleiku.',
        thumbnail: 'https://placehold.co/800x450/1F242D/F59E0B.png?text=HAGL+Supporters+Club',
        status: 'DRAFT',
        isFeatured: false,
        publishedAt: null,
        sourceName: 'HAGL Fan Club',
        sourceUrl: 'https://hagl.com.vn',
      },
    ];

    for (const item of sampleNews) {
      const exists = await prisma.news.findUnique({ where: { slug: item.slug } });
      if (!exists) {
        const { sourceName, sourceUrl, ...newsData } = item;
        await prisma.news.create({
          data: {
            ...newsData,
            authorId: author.id,
            sources: { create: [{ sourceName, sourceUrl }] },
          },
        });
      }
    }
  }

  // 7. Product Categories & Products
  const catJersey = await prisma.productCategory.upsert({
    where: { slug: 'ao-dau' },
    update: {},
    create: { name: 'Áo đấu chính thức', slug: 'ao-dau' },
  });
  const catTraining = await prisma.productCategory.upsert({
    where: { slug: 'tap-luyen' },
    update: {},
    create: { name: 'Trang phục tập luyện', slug: 'tap-luyen' },
  });
  const catAccessory = await prisma.productCategory.upsert({
    where: { slug: 'phu-kien' },
    update: {},
    create: { name: 'Phụ kiện cổ động', slug: 'phu-kien' },
  });

  const sampleProducts = [
    {
      categoryId: catJersey.id,
      name: 'Áo Đấu Sân Nhà HAGL 2024/25 (Player Edition)',
      slug: 'ao-dau-san-nha-hagl-2024-25',
      description:
        'Phiên bản thi đấu chính thức của CLB Hoàng Anh Gia Lai. Sắc vàng truyền thống kết hợp viền xanh navy, vải thể thao thoáng khí cao cấp.',
      basePrice: 650000,
      thumbnail: 'https://placehold.co/600x600/F59E0B/0F2557.png?text=Ao+Dau+San+Nha+HAGL',
      isFeatured: true,
      variants: [
        { sku: 'HAGL-HOME-24-S', size: 'S', price: 650000, stock: 10 },
        { sku: 'HAGL-HOME-24-M', size: 'M', price: 650000, stock: 15 },
        { sku: 'HAGL-HOME-24-L', size: 'L', price: 650000, stock: 12 },
        { sku: 'HAGL-HOME-24-XL', size: 'XL', price: 650000, stock: 8 },
      ],
    },
    {
      categoryId: catJersey.id,
      name: 'Áo Đấu Sân Khách HAGL 2024/25',
      slug: 'ao-dau-san-khach-hagl-2024-25',
      description: 'Thiết kế trắng thanh lịch dành cho các chuyến làm khách tại LPBank V.League 1.',
      basePrice: 650000,
      thumbnail: 'https://placehold.co/600x600/F8FAFC/0F2557.png?text=Ao+Dau+San+Khach+HAGL',
      isFeatured: true,
      variants: [
        { sku: 'HAGL-AWAY-24-M', size: 'M', price: 650000, stock: 12 },
        { sku: 'HAGL-AWAY-24-L', size: 'L', price: 650000, stock: 10 },
      ],
    },
    {
      categoryId: catTraining.id,
      name: 'Áo Polo Di Chuyển CLB HAGL (Xanh Navy)',
      slug: 'ao-polo-di-chuyen-clb-hagl-navy',
      description: 'Vải Pique thấm hút mồ hôi, phù hợp mặc hằng ngày và cổ vũ trên khán đài.',
      basePrice: 450000,
      thumbnail: 'https://placehold.co/600x600/0F2557/F59E0B.png?text=Ao+Polo+Navy+HAGL',
      isFeatured: false,
      variants: [
        { sku: 'HAGL-POLO-24-M', size: 'M', price: 450000, stock: 14 },
        { sku: 'HAGL-POLO-24-L', size: 'L', price: 450000, stock: 11 },
      ],
    },
    {
      categoryId: catAccessory.id,
      name: 'Khăn Len Cổ Động "Pleiku Ơi! Khát Vọng Bay Xa"',
      slug: 'khan-len-co-dong-pleiku-oi',
      description: 'Khăn len dệt 2 lớp cao cấp in khẩu hiệu truyền thống của hội CĐV HAGL.',
      basePrice: 180000,
      thumbnail: 'https://placehold.co/600x600/991B1B/F59E0B.png?text=Khan+Co+Dong+Pleiku',
      isFeatured: true,
      variants: [
        { sku: 'HAGL-SCARF-FREE', size: 'Free Size', price: 180000, stock: 45 },
      ],
    },
  ];

  for (const prod of sampleProducts) {
    const exists = await prisma.product.findUnique({ where: { slug: prod.slug } });
    if (!exists) {
      const { variants, ...prodData } = prod;
      await prisma.product.create({
        data: {
          ...prodData,
          status: 'AVAILABLE',
          images: { create: [{ imageUrl: prod.thumbnail, sortOrder: 0 }] },
          variants: { create: variants },
        },
      });
    }
  }

  console.log('Seed completed successfully!');
}

client.$transaction(seed, { timeout: 60000 })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await client.$disconnect();
  });
