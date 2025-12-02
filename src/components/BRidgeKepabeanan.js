import React from 'react';
import { Box, Typography, Paper, Grid, Card, CardContent } from '@mui/material';
import {
  Input as InputIcon,
  Output as OutputIcon,
  Build as BuildIcon,
  Inventory as InventoryIcon,
  CheckCircle as CheckCircleIcon,
  Settings as SettingsIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import BRidgeKepabeananLayout from './BRidgeKepabeananLayout';

// Menu items with icons and colors
const menuItems = [
  {
    icon: InputIcon,
    title: 'Laporan Pemasukan Barang',
    description: 'Lihat detail penerimaan barang ke gudang',
    gradient: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
    iconBg: 'rgba(25, 118, 210, 0.1)',
    iconColor: '#1976d2',
  },
  {
    icon: OutputIcon,
    title: 'Laporan Pengeluaran Barang',
    description: 'Pantau pergerakan barang keluar dari gudang',
    gradient: 'linear-gradient(135deg, #f44336 0%, #ef5350 100%)',
    iconBg: 'rgba(244, 67, 54, 0.1)',
    iconColor: '#f44336',
  },
  {
    icon: BuildIcon,
    title: 'Laporan Posisi WIP',
    description: 'Lihat posisi barang dalam proses (Work In Progress)',
    gradient: 'linear-gradient(135deg, #ff9800 0%, #ffb74d 100%)',
    iconBg: 'rgba(255, 152, 0, 0.1)',
    iconColor: '#ff9800',
  },
  {
    icon: InventoryIcon,
    title: 'Laporan Mutasi Bahan Baku',
    description: 'Agregasi lengkap pergerakan bahan baku dengan saldo dan selisih',
    gradient: 'linear-gradient(135deg, #4caf50 0%, #66bb6a 100%)',
    iconBg: 'rgba(76, 175, 80, 0.1)',
    iconColor: '#4caf50',
  },
  {
    icon: CheckCircleIcon,
    title: 'Laporan Mutasi Barang Jadi',
    description: 'Laporan barang produk selesai',
    gradient: 'linear-gradient(135deg, #9c27b0 0%, #ba68c8 100%)',
    iconBg: 'rgba(156, 39, 176, 0.1)',
    iconColor: '#9c27b0',
  },
  {
    icon: SettingsIcon,
    title: 'Laporan Mutasi Mesin & Peralatan',
    description: 'Tracking aset tetap dan peralatan',
    gradient: 'linear-gradient(135deg, #607d8b 0%, #90a4ae 100%)',
    iconBg: 'rgba(96, 125, 139, 0.1)',
    iconColor: '#607d8b',
  },
  {
    icon: CancelIcon,
    title: 'Laporan Barang Reject/Scrap',
    description: 'Catatan barang cacat dan disposition-nya',
    gradient: 'linear-gradient(135deg, #795548 0%, #a1887f 100%)',
    iconBg: 'rgba(121, 85, 72, 0.1)',
    iconColor: '#795548',
  },
];

export default function BRidgeKepabeanan() {
  return (
    <BRidgeKepabeananLayout
      title="Portal Kepabeanan"
      subtitle="Pusat Kontrol Laporan dan Peraturan Kepabeanan"
      breadcrumbs={['Portal Kepabeanan']}
    >
      {/* Welcome Card */}
      <Card sx={{
        mb: 4,
        borderRadius: 3,
        background: 'linear-gradient(145deg, #ffffff 0%, #f8fafc 100%)',
        boxShadow: '0 10px 40px rgba(0,0,0,0.08)',
        border: '1px solid rgba(0,0,0,0.05)',
        overflow: 'hidden',
      }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            mb: 3,
            pb: 2.5,
            borderBottom: '2px solid',
            borderImage: 'linear-gradient(90deg, #1976d2, #42a5f5, transparent) 1',
          }}>
            <Box sx={{
              width: 56,
              height: 56,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(25, 118, 210, 0.3)',
            }}>
              <InventoryIcon sx={{ color: 'white', fontSize: 32 }} />
            </Box>
            <Box>
              <Typography variant="h4" sx={{
                fontWeight: 700,
                color: '#1e293b',
                letterSpacing: '-0.5px',
              }}>
                Selamat Datang di Portal Kepabeanan
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.secondary', mt: 0.5 }}>
                Pilih salah satu laporan dari menu samping atau daftar di bawah ini untuk memulai
              </Typography>
            </Box>
          </Box>

          {/* Menu Grid */}
          <Grid container spacing={2.5}>
            {menuItems.map((menu, index) => {
              const IconComponent = menu.icon;
              return (
                <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                  <Card sx={{
                    height: '100%',
                    borderRadius: 2.5,
                    background: 'white',
                    border: '1px solid rgba(0,0,0,0.06)',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    position: 'relative',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 12px 32px rgba(0,0,0,0.12)',
                      borderColor: 'transparent',
                      '& .menu-icon-box': {
                        transform: 'scale(1.1)',
                      },
                      '& .menu-gradient-bar': {
                        height: '4px',
                      },
                    },
                  }}>
                    {/* Gradient bar at top */}
                    <Box
                      className="menu-gradient-bar"
                      sx={{
                        height: '3px',
                        background: menu.gradient,
                        transition: 'height 0.2s ease',
                      }}
                    />
                    <CardContent sx={{ p: 2.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                        <Box
                          className="menu-icon-box"
                          sx={{
                            width: 44,
                            height: 44,
                            borderRadius: 2,
                            backgroundColor: menu.iconBg,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'transform 0.2s ease',
                            flexShrink: 0,
                          }}
                        >
                          <IconComponent sx={{ color: menu.iconColor, fontSize: 24 }} />
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="subtitle2" sx={{
                            fontWeight: 600,
                            color: '#1e293b',
                            mb: 0.5,
                            lineHeight: 1.3,
                          }}>
                            {menu.title}
                          </Typography>
                          <Typography variant="caption" sx={{
                            color: 'text.secondary',
                            display: 'block',
                            lineHeight: 1.4,
                          }}>
                            {menu.description}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>

          {/* Help tip */}
          <Box sx={{
            mt: 4,
            p: 2.5,
            borderRadius: 2,
            background: 'linear-gradient(145deg, rgba(25, 118, 210, 0.04) 0%, rgba(25, 118, 210, 0.08) 100%)',
            border: '1px solid rgba(25, 118, 210, 0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
          }}>
            <Box sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Typography sx={{ fontSize: 20 }}>💡</Typography>
            </Box>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#1976d2', mb: 0.25 }}>
                Tips Navigasi
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Gunakan menu di sidebar untuk navigasi antar laporan dan filter untuk melihat data spesifik.
                Setiap laporan mendukung export ke format CSV, PDF, atau Excel.
              </Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Quick Stats Section */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{
            borderRadius: 3,
            background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
            color: 'white',
            boxShadow: '0 8px 24px rgba(25, 118, 210, 0.25)',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              right: 0,
              width: '80px',
              height: '80px',
              background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%)',
              transform: 'translate(20%, -20%)',
            },
          }}>
            <CardContent sx={{ position: 'relative', zIndex: 1, p: 2.5 }}>
              <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Pemasukan
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                —
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                Lihat laporan untuk detail
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{
            borderRadius: 3,
            background: 'linear-gradient(135deg, #f44336 0%, #ef5350 100%)',
            color: 'white',
            boxShadow: '0 8px 24px rgba(244, 67, 54, 0.25)',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              right: 0,
              width: '80px',
              height: '80px',
              background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%)',
              transform: 'translate(20%, -20%)',
            },
          }}>
            <CardContent sx={{ position: 'relative', zIndex: 1, p: 2.5 }}>
              <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Pengeluaran
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                —
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                Lihat laporan untuk detail
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{
            borderRadius: 3,
            background: 'linear-gradient(135deg, #ff9800 0%, #ffb74d 100%)',
            color: 'white',
            boxShadow: '0 8px 24px rgba(255, 152, 0, 0.25)',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              right: 0,
              width: '80px',
              height: '80px',
              background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%)',
              transform: 'translate(20%, -20%)',
            },
          }}>
            <CardContent sx={{ position: 'relative', zIndex: 1, p: 2.5 }}>
              <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                WIP Aktif
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                —
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                Lihat laporan untuk detail
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{
            borderRadius: 3,
            background: 'linear-gradient(135deg, #4caf50 0%, #66bb6a 100%)',
            color: 'white',
            boxShadow: '0 8px 24px rgba(76, 175, 80, 0.25)',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              right: 0,
              width: '80px',
              height: '80px',
              background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%)',
              transform: 'translate(20%, -20%)',
            },
          }}>
            <CardContent sx={{ position: 'relative', zIndex: 1, p: 2.5 }}>
              <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Mutasi
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5 }}>
                —
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                Lihat laporan untuk detail
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </BRidgeKepabeananLayout>
  );
}
