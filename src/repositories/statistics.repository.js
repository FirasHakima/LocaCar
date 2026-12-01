import prisma from '../database/prisma.js';

export const fetchGeneralStats = async () => {
  const now = new Date();
  const [vehiclesTotal, vehiclesAvailable, customers, reservations, reservationsInProgress] = await Promise.all([
    prisma.vehicle.count(),
    prisma.vehicle.count({ where: { isAvailable: true } }),
    prisma.customer.count(),
    prisma.reservation.count(),
    prisma.reservation.count({
      where: {
        status: 'CONFIRMED',
        startDate: { lte: now },
        endDate: { gt: now },
      },
    }),
  ]);

  return {
    vehiclesTotal,
    vehiclesAvailable,
    customers,
    reservations,
    reservationsInProgress,
  };
};

export const fetchYearlyReservations = async (year) => {
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year + 1, 0, 1));

  const [count, totalRevenue, averageDuration, topVehicle] = await Promise.all([
    prisma.reservation.count({
      where: { startDate: { gte: start, lt: end } },
    }),
    prisma.reservation.aggregate({
      where: {
        startDate: { gte: start, lt: end },
        status: 'COMPLETED',
      },
      _sum: { totalPrice: true },
    }),
    prisma.reservation.findMany({
      where: { startDate: { gte: start, lt: end } },
      select: { startDate: true, endDate: true },
    }),
    prisma.reservation.groupBy({
      by: ['vehicleId'],
      where: { startDate: { gte: start, lt: end } },
      _count: { vehicleId: true },
      orderBy: { _count: { vehicleId: 'desc' } },
      take: 1,
    }),
  ]);

  const totalDays = averageDuration.reduce((sum, reservation) => {
    const days = Math.max(1, Math.ceil((reservation.endDate - reservation.startDate) / 86400000));
    return sum + days;
  }, 0);

  const topVehicleData = topVehicle[0]
    ? await prisma.vehicle.findUnique({ where: { id: topVehicle[0].vehicleId } })
    : null;

  return {
    total: count,
    revenue: totalRevenue._sum.totalPrice ?? 0,
    averageDurationDays: count ? totalDays / count : 0,
    topVehicle: topVehicleData,
    topVehicleCount: topVehicle[0]?._count.vehicleId ?? 0,
  };
};
