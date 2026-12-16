// app/static/js/kasir/core/skeleton.js
/**
 * Skeleton UI Engine untuk TMBilling Kasir
 * Menyediakan placeholder pemuatan berbentuk konten (Content-Shaped Skeleton)
 * yang 100% selaras dengan layout data riil di seluruh breakpoint (lg, xl, 2xl)
 * dan tema gelap Noir / Dark Mode TMBilling.
 */
const Skeleton = {
    pcCards: SkeletonCards.pcCards,
    menuCards: SkeletonCards.menuCards,
    memberTable: SkeletonTables.memberTable,
    logRows: SkeletonTables.logRows,
    gameRows: SkeletonGame.gameRows,
    blackoutCards: SkeletonCards.blackoutCards,
    paketTable: SkeletonGame.paketTable,
    pcManagementGrid: SkeletonLayouts.pcManagementGrid,
    tournamentCards: SkeletonCards.tournamentCards,
    tournamentBracket: SkeletonLayouts.tournamentBracket,
};
window.Skeleton = Skeleton;
