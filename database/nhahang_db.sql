-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Dec 24, 2026 at 09:01 AM
-- Server version: 8.4.7
-- PHP Version: 8.3.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `nhahang_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `ban_an`
--

DROP TABLE IF EXISTS `ban_an`;
CREATE TABLE IF NOT EXISTS `ban_an` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `khu_vuc_id` int UNSIGNED NOT NULL,
  `ma_ban` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `qr_token` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `suc_chua` tinyint UNSIGNED NOT NULL,
  `trang_thai` enum('trong','dang_phuc_vu','da_dat','bao_tri') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'trong',
  `ghi_chu` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_ban` (`ma_ban`),
  UNIQUE KEY `qr_token` (`qr_token`),
  KEY `idx_ban_trang_thai` (`khu_vuc_id`,`trang_thai`)
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Bàn ăn: trống / đang phục vụ / đã đặt';

--
-- Dumping data for table `ban_an`
--

INSERT INTO `ban_an` (`id`, `khu_vuc_id`, `ma_ban`, `qr_token`, `suc_chua`, `trang_thai`, `ghi_chu`) VALUES
(2, 1, 'B02', '03192535c2d23ceef760a11f70f58d5af6b47563a56b31138ea8d79aa8c3a293', 4, 'trong', 'Đang phục vụ khách'),
(3, 1, 'B03', 'ae5d2dea293129f7d3d93cd92812056407f2d7bc75e54acf88dd2f774f44d608', 6, 'trong', 'Bàn dài giữa phòng'),
(4, 2, 'VIP01', 'd10db80d80a249030751b4b35e8263c667285ec6a43323a31462b91b09edfaf6', 10, 'trong', 'Phòng VIP máy lạnh, đã đặt trước'),
(5, 2, 'VIP02', NULL, 8, 'trong', 'Phòng VIP view đẹp'),
(6, 3, 'ST01', NULL, 2, 'trong', 'Khu vực sân thượng ngắm cảnh'),
(13, 1, 'B04', NULL, 2, 'trong', 'Bàn đôi gần cửa sổ'),
(14, 1, 'B05', NULL, 4, 'trong', 'Bàn dành cho gia đình nhỏ'),
(15, 1, 'B06', NULL, 4, 'trong', 'Bàn gần quầy phục vụ'),
(16, 1, 'B07', NULL, 6, 'trong', 'Bàn dài dành cho nhóm bạn'),
(17, 1, 'B08', NULL, 8, 'trong', 'Bàn lớn dành cho nhóm đông người'),
(18, 1, 'B09', NULL, 2, 'trong', 'Bàn đôi trong góc yên tĩnh'),
(19, 1, 'B10', NULL, 4, 'bao_tri', 'Đang bảo trì bàn ghế'),
(20, 2, 'VIP03', NULL, 10, 'trong', 'Phòng VIP dành cho gia đình'),
(21, 2, 'VIP04', 'f9347a2a32061c6a4b34e64d2b90e79ec381e7e12876cc1dbac6b565897e84fb', 12, 'trong', 'Phòng VIP dành cho tiệc sinh nhật'),
(22, 2, 'VIP05', '209d4070755f6b6f767ad09c693a5ddbf67373297d6f2853221ac00d611feed5', 8, 'trong', 'Phòng VIP đang phục vụ khách'),
(23, 2, 'VIP06', NULL, 15, 'trong', 'Phòng VIP dành cho khách đoàn'),
(24, 3, 'ST02', NULL, 2, 'trong', 'Bàn đôi ngoài trời'),
(25, 3, 'ST03', '7464270db670604a5bdeafcbd5111c7485c4f2998c8c5aabc81b31ebf1cc15d3', 4, 'trong', 'Bàn sân thượng view đẹp'),
(26, 3, 'ST04', 'd36d5bc690a5de9e359e830447172e5ce442e879467eff1270161ab23f6c2f42', 6, 'trong', 'Bàn dành cho nhóm bạn'),
(27, 3, 'ST05', '88271132087a41f14ae156c49193af58c65b53a2fcd581f8e009b4d87f800fc8', 8, 'trong', 'Bàn lớn khu vực sân vườn');

-- --------------------------------------------------------

--
-- Table structure for table `cai_dat_he_thong`
--

DROP TABLE IF EXISTS `cai_dat_he_thong`;
CREATE TABLE IF NOT EXISTS `cai_dat_he_thong` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ma_cai_dat` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `gia_tri` longtext COLLATE utf8mb4_unicode_ci,
  `nhom_cai_dat` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mo_ta` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ngay_cap_nhat` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_cai_dat` (`ma_cai_dat`)
) ENGINE=InnoDB AUTO_INCREMENT=112 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cai_dat_he_thong`
--

INSERT INTO `cai_dat_he_thong` (`id`, `ma_cai_dat`, `gia_tri`, `nhom_cai_dat`, `mo_ta`, `ngay_cap_nhat`) VALUES
(1, 'ten_nha_hang', 'Cơm Việt', 'nha_hang', 'Tên nhà hàng', '2026-12-09 15:55:50'),
(2, 'dia_chi', 'Quốc Lộ 50,xã Hưng Long, TP. Hồ Chí Minh', 'nha_hang', 'Địa chỉ nhà hàng', '2026-11-15 17:33:32'),
(3, 'so_dien_thoai', '0359898732', 'nha_hang', 'Số điện thoại', '2026-11-15 17:33:32'),
(4, 'email', 'voanhtuan280804@gmail.com', 'nha_hang', 'Email', '2026-11-15 17:33:32'),
(5, 'gio_mo_cua', '07:00', 'nha_hang', 'Giờ mở cửa', '2026-12-09 16:09:15'),
(6, 'gio_dong_cua', '23:59', 'nha_hang', 'Giờ đóng cửa', '2026-12-09 16:09:27'),
(7, 'logo', '/uploads/logo/logo-1796042913196-510544863.jpg', 'nha_hang', 'Logo', '2026-11-30 12:48:33'),
(8, 'tien_te', 'VND', 'thanh_toan', 'Đơn vị tiền tệ', '2026-11-15 16:01:33'),
(9, 'phu_thu', '5', 'thanh_toan', 'Phụ thu', '2026-11-16 15:23:09'),
(10, 'thoi_gian_giu_ban', '20', 'dat_ban', 'Thời gian giữ bàn', '2026-11-28 10:19:09'),
(11, 'thoi_gian_dat_truoc', '2', 'dat_ban', 'Thời gian đặt trước tối thiểu', '2026-11-30 10:07:13'),
(12, 'so_khach_toi_da', '15', 'dat_ban', 'Số khách tối đa', '2026-12-23 13:08:52'),
(13, 'cho_phep_huy_dat_ban', '0', 'dat_ban', 'Cho phép hủy đặt bàn', '2026-12-09 16:06:50'),
(14, 'loai_phu_thu', 'phan_tram', 'thanh_toan', NULL, '2026-11-16 15:23:09'),
(15, 'ma_ngan_hang', 'MB', 'thanh_toan', 'Mã ngân hàng (VietQR)', '2026-11-26 09:56:46'),
(16, 'so_tai_khoan', '0000844954177', 'thanh_toan', 'Số tài khoản nhận tiền', '2026-11-26 09:56:46'),
(17, 'ten_tai_khoan', 'COM VIET', 'thanh_toan', 'Tên chủ tài khoản', '2026-11-17 11:53:44'),
(18, 'phan_tram_dat_coc', '10', 'dat_ban', NULL, '2026-12-23 15:53:03');

-- --------------------------------------------------------

--
-- Table structure for table `cai_dat_thong_bao`
--

DROP TABLE IF EXISTS `cai_dat_thong_bao`;
CREATE TABLE IF NOT EXISTS `cai_dat_thong_bao` (
  `id` int NOT NULL AUTO_INCREMENT,
  `ma_thong_bao` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ten_thong_bao` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `kich_hoat` tinyint(1) DEFAULT '1',
  `ngay_cap_nhat` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_thong_bao` (`ma_thong_bao`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cai_dat_thong_bao`
--

INSERT INTO `cai_dat_thong_bao` (`id`, `ma_thong_bao`, `ten_thong_bao`, `kich_hoat`, `ngay_cap_nhat`) VALUES
(1, 'don_hang_moi', 'Đơn hàng mới', 1, '2026-11-16 17:04:19'),
(2, 'dat_ban_moi', 'Đặt bàn mới', 1, '2026-11-16 17:01:19'),
(3, 'don_hang_hoan_thanh', 'Đơn hàng hoàn thành', 1, '2026-11-16 17:00:07'),
(4, 'nguyen_lieu_sap_het', 'Nguyên liệu sắp hết', 1, '2026-11-15 16:01:33');

-- --------------------------------------------------------

--
-- Table structure for table `cau_hinh_thue`
--

DROP TABLE IF EXISTS `cau_hinh_thue`;
CREATE TABLE IF NOT EXISTS `cau_hinh_thue` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ten` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `ty_le` decimal(5,2) NOT NULL,
  `dang_ap_dung` tinyint(1) NOT NULL DEFAULT '1',
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cau_hinh_thue`
--

INSERT INTO `cau_hinh_thue` (`id`, `ten`, `ty_le`, `dang_ap_dung`, `ngay_cap_nhat`) VALUES
(1, 'VAT', 9.00, 1, '2026-11-16 23:51:00');

-- --------------------------------------------------------

--
-- Table structure for table `chat_da_doc`
--

DROP TABLE IF EXISTS `chat_da_doc`;
CREATE TABLE IF NOT EXISTS `chat_da_doc` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `tin_nhan_id` bigint NOT NULL,
  `nhan_vien_id` int UNSIGNED NOT NULL,
  `da_doc_luc` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_chat_read` (`tin_nhan_id`,`nhan_vien_id`),
  KEY `fk_chat_read_employee` (`nhan_vien_id`)
) ENGINE=InnoDB AUTO_INCREMENT=285 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `chat_da_doc`
--

INSERT INTO `chat_da_doc` (`id`, `tin_nhan_id`, `nhan_vien_id`, `da_doc_luc`) VALUES
(1, 1, 3, '2026-12-07 17:44:49'),
(2, 1, 1, '2026-12-07 17:44:52'),
(6, 2, 5, '2026-12-07 17:45:13'),
(7, 2, 3, '2026-12-07 17:45:13'),
(15, 3, 5, '2026-12-07 17:46:28'),
(17, 3, 1, '2026-12-07 17:46:28'),
(27, 4, 3, '2026-12-07 18:01:13'),
(31, 4, 1, '2026-12-07 18:01:25'),
(40, 5, 3, '2026-12-07 18:07:40'),
(41, 6, 3, '2026-12-07 18:07:40'),
(42, 7, 3, '2026-12-07 18:07:40'),
(51, 8, 1, '2026-12-07 18:10:16'),
(55, 5, 5, '2026-12-07 18:12:15'),
(56, 6, 5, '2026-12-07 18:12:15'),
(57, 7, 5, '2026-12-07 18:12:15'),
(58, 8, 5, '2026-12-07 18:12:15'),
(66, 9, 1, '2026-12-07 18:12:27'),
(86, 9, 3, '2026-12-07 18:17:36'),
(147, 10, 5, '2026-12-17 09:54:55'),
(161, 10, 3, '2026-12-24 08:07:57'),
(276, 11, 3, '2026-12-24 08:57:36');

-- --------------------------------------------------------

--
-- Table structure for table `chat_tin_nhan`
--

DROP TABLE IF EXISTS `chat_tin_nhan`;
CREATE TABLE IF NOT EXISTS `chat_tin_nhan` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `nguoi_gui_id` int UNSIGNED NOT NULL,
  `noi_dung` text NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_chat_nguoi_gui` (`nguoi_gui_id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `chat_tin_nhan`
--

INSERT INTO `chat_tin_nhan` (`id`, `nguoi_gui_id`, `noi_dung`, `created_at`) VALUES
(1, 5, 'Alo', '2026-12-07 17:44:49'),
(2, 1, 'Alo', '2026-12-07 17:45:13'),
(3, 3, 'Alo', '2026-12-07 17:46:28'),
(4, 5, 'Alo', '2026-12-07 17:46:43'),
(5, 1, 'alo', '2026-12-07 18:05:01'),
(6, 1, 'alo', '2026-12-07 18:05:14'),
(7, 1, 'alo', '2026-12-07 18:07:17'),
(8, 3, 'alo', '2026-12-07 18:07:49'),
(9, 5, 'alo', '2026-12-07 18:12:23'),
(10, 1, 'Alo', '2026-12-09 14:20:56'),
(11, 1, 'Alo', '2026-12-24 08:57:36');

-- --------------------------------------------------------

--
-- Table structure for table `chi_tiet_combo`
--

DROP TABLE IF EXISTS `chi_tiet_combo`;
CREATE TABLE IF NOT EXISTS `chi_tiet_combo` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `combo_id` int UNSIGNED NOT NULL,
  `mon_an_id` int UNSIGNED NOT NULL,
  `so_luong` smallint UNSIGNED NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_combo_mon` (`combo_id`,`mon_an_id`),
  KEY `idx_ct_combo_mon` (`mon_an_id`)
) ENGINE=InnoDB AUTO_INCREMENT=43 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `chi_tiet_combo`
--

INSERT INTO `chi_tiet_combo` (`id`, `combo_id`, `mon_an_id`, `so_luong`) VALUES
(31, 2, 13, 1),
(32, 2, 1, 1),
(39, 3, 3, 1),
(40, 3, 15, 1),
(41, 3, 6, 1),
(42, 3, 16, 1);

-- --------------------------------------------------------

--
-- Table structure for table `chi_tiet_dat_ban`
--

DROP TABLE IF EXISTS `chi_tiet_dat_ban`;
CREATE TABLE IF NOT EXISTS `chi_tiet_dat_ban` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `dat_ban_id` int UNSIGNED NOT NULL,
  `mon_an_id` int UNSIGNED DEFAULT NULL,
  `combo_id` int UNSIGNED DEFAULT NULL,
  `ten_mon` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `don_gia` decimal(12,2) NOT NULL DEFAULT '0.00',
  `so_luong` int UNSIGNED NOT NULL DEFAULT '1',
  `trang_thai` enum('cho_che_bien','dang_che_bien','hoan_thanh','da_huy','da_chuyen_don') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cho_che_bien',
  `gio_bat_dau_che_bien` datetime DEFAULT NULL,
  `gio_hoan_thanh` datetime DEFAULT NULL,
  `dau_bep_id` int UNSIGNED DEFAULT NULL,
  `thanh_tien` decimal(15,2) NOT NULL DEFAULT '0.00',
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_dat_ban` (`dat_ban_id`),
  KEY `idx_mon_an` (`mon_an_id`),
  KEY `idx_combo` (`combo_id`),
  KEY `idx_ctdb_bep` (`trang_thai`,`dat_ban_id`)
) ;

--
-- Dumping data for table `chi_tiet_dat_ban`
--

INSERT INTO `chi_tiet_dat_ban` (`id`, `dat_ban_id`, `mon_an_id`, `combo_id`, `ten_mon`, `don_gia`, `so_luong`, `trang_thai`, `gio_bat_dau_che_bien`, `gio_hoan_thanh`, `dau_bep_id`, `thanh_tien`, `ngay_tao`) VALUES
(181, 106, 16, NULL, 'Rau câu dừa', 25000.00, 1, 'cho_che_bien', NULL, NULL, NULL, 25000.00, '2026-12-21 00:14:34'),
(182, 107, 16, NULL, 'Rau câu dừa', 25000.00, 1, 'cho_che_bien', NULL, NULL, NULL, 25000.00, '2026-12-21 00:20:02'),
(183, 108, 16, NULL, 'Rau câu dừa', 25000.00, 1, 'hoan_thanh', '2026-12-21 15:38:04', '2026-12-21 15:38:07', 3, 25000.00, '2026-12-21 00:31:22'),
(184, 109, 16, NULL, 'Rau câu dừa', 25000.00, 1, '', '2026-12-23 21:52:34', '2026-12-23 21:52:35', 3, 25000.00, '2026-12-23 21:24:18'),
(185, 110, NULL, 3, 'Dành cho 4 người', 300000.00, 1, 'hoan_thanh', '2026-12-23 21:52:28', '2026-12-23 21:52:30', 3, 300000.00, '2026-12-23 21:51:31'),
(186, 111, 13, NULL, 'Canh rau ngót thịt bằm', 45000.00, 1, 'hoan_thanh', '2026-12-23 22:54:14', '2026-12-23 22:54:14', 3, 45000.00, '2026-12-23 22:53:31'),
(187, 113, 13, NULL, 'Canh rau ngót thịt bằm', 45000.00, 1, 'hoan_thanh', '2026-12-24 15:02:18', '2026-12-24 15:02:18', 3, 45000.00, '2026-12-24 13:58:10');

-- --------------------------------------------------------

--
-- Table structure for table `chi_tiet_goi_mon`
--

DROP TABLE IF EXISTS `chi_tiet_goi_mon`;
CREATE TABLE IF NOT EXISTS `chi_tiet_goi_mon` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `don_goi_mon_id` int UNSIGNED NOT NULL,
  `mon_an_id` int UNSIGNED NOT NULL,
  `combo_id` int UNSIGNED DEFAULT NULL,
  `chi_tiet_dat_ban_id` int UNSIGNED DEFAULT NULL,
  `so_luong` smallint UNSIGNED NOT NULL,
  `don_gia` decimal(12,2) NOT NULL,
  `trang_thai` enum('chua_gui','cho_che_bien','dang_che_bien','hoan_thanh','da_phuc_vu','da_huy') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'chua_gui',
  `gio_chuyen_bep` datetime DEFAULT NULL,
  `gio_bat_dau_che_bien` datetime DEFAULT NULL,
  `gio_hoan_thanh` datetime DEFAULT NULL,
  `gio_phuc_vu` datetime DEFAULT NULL,
  `dau_bep_id` int UNSIGNED DEFAULT NULL,
  `dot_gui_bep` smallint UNSIGNED DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `mon_an_id` (`mon_an_id`),
  KEY `dau_bep_id` (`dau_bep_id`),
  KEY `idx_ctgm_bep` (`trang_thai`,`gio_chuyen_bep`),
  KEY `idx_ctgm_don` (`don_goi_mon_id`),
  KEY `idx_ctgm_ctdb` (`chi_tiet_dat_ban_id`)
) ENGINE=InnoDB AUTO_INCREMENT=481 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `chi_tiet_goi_mon`
--

INSERT INTO `chi_tiet_goi_mon` (`id`, `don_goi_mon_id`, `mon_an_id`, `combo_id`, `chi_tiet_dat_ban_id`, `so_luong`, `don_gia`, `trang_thai`, `gio_chuyen_bep`, `gio_bat_dau_che_bien`, `gio_hoan_thanh`, `gio_phuc_vu`, `dau_bep_id`, `dot_gui_bep`) VALUES
(380, 118, 12, NULL, 159, 1, 75000.00, 'da_phuc_vu', '2026-12-02 18:06:47', NULL, NULL, '2026-12-02 18:06:57', NULL, NULL),
(381, 118, 2, NULL, 160, 1, 65000.00, 'da_phuc_vu', '2026-12-02 18:06:47', NULL, NULL, '2026-12-02 18:06:58', NULL, NULL),
(382, 119, 10, NULL, 161, 1, 95000.00, 'da_phuc_vu', '2026-12-02 18:09:26', '2026-12-02 18:09:41', '2026-12-02 18:09:45', '2026-12-02 18:10:03', NULL, NULL),
(383, 119, 12, NULL, 162, 1, 75000.00, 'da_phuc_vu', '2026-12-02 18:09:26', '2026-12-02 18:09:41', '2026-12-02 18:09:45', '2026-12-02 18:10:03', NULL, NULL),
(384, 119, 23, NULL, NULL, 1, 25000.00, 'da_phuc_vu', '2026-12-02 18:18:42', '2026-12-02 18:18:47', '2026-12-02 18:18:47', '2026-12-02 18:18:59', NULL, 1),
(385, 120, 10, NULL, 163, 2, 95000.00, 'da_phuc_vu', '2026-12-02 20:55:53', '2026-12-02 20:56:01', '2026-12-02 20:56:04', '2026-12-02 20:56:14', NULL, NULL),
(386, 121, 13, NULL, NULL, 1, 45000.00, 'da_phuc_vu', '2026-12-02 21:03:58', '2026-12-02 21:04:01', '2026-12-02 21:04:03', '2026-12-02 21:04:23', NULL, 1),
(387, 121, 15, NULL, NULL, 1, 40000.00, 'da_phuc_vu', '2026-12-02 21:03:58', '2026-12-02 21:04:01', '2026-12-02 21:04:03', '2026-12-02 21:04:24', NULL, 1),
(388, 122, 1, 2, 164, 1, 55000.00, 'da_phuc_vu', '2026-12-02 22:23:05', NULL, NULL, '2026-12-02 22:23:11', NULL, NULL),
(389, 122, 13, 2, 164, 1, 0.00, 'da_phuc_vu', '2026-12-02 22:23:05', NULL, NULL, '2026-12-02 22:23:12', NULL, NULL),
(390, 123, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-03 17:43:01', '2026-12-03 17:43:25', '2026-12-03 17:43:26', '2026-12-03 17:43:36', NULL, 1),
(391, 123, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-03 17:43:01', '2026-12-03 17:43:25', '2026-12-03 17:43:26', '2026-12-03 17:43:37', NULL, 1),
(392, 124, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-07 20:25:39', '2026-12-07 20:55:15', '2026-12-07 20:55:21', '2026-12-07 20:56:08', NULL, 1),
(393, 124, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-07 20:25:39', '2026-12-07 20:55:15', '2026-12-07 20:55:21', '2026-12-07 20:56:08', NULL, 1),
(394, 124, 4, NULL, NULL, 1, 95000.00, 'da_phuc_vu', '2026-12-07 20:25:39', '2026-12-07 20:55:15', '2026-12-07 20:55:21', '2026-12-07 20:56:09', NULL, 1),
(395, 124, 3, NULL, NULL, 1, 180000.00, 'da_phuc_vu', '2026-12-07 20:25:52', '2026-12-07 20:55:15', '2026-12-07 20:55:21', '2026-12-07 20:56:10', NULL, 1),
(396, 125, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-07 20:26:13', '2026-12-07 21:06:37', '2026-12-07 21:06:38', '2026-12-07 21:07:04', NULL, 1),
(397, 125, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-07 20:26:13', '2026-12-07 21:08:31', '2026-12-07 21:08:31', '2026-12-07 21:08:48', NULL, 1),
(398, 126, 4, NULL, NULL, 1, 95000.00, 'da_phuc_vu', '2026-12-07 21:28:01', '2026-12-07 22:08:46', '2026-12-07 22:08:47', '2026-12-07 22:09:16', NULL, 1),
(399, 126, 10, NULL, NULL, 1, 95000.00, 'da_phuc_vu', '2026-12-07 21:28:01', '2026-12-07 22:08:48', '2026-12-07 22:08:48', '2026-12-07 22:09:17', NULL, 1),
(400, 126, 3, NULL, NULL, 1, 180000.00, 'da_phuc_vu', '2026-12-07 21:28:39', '2026-12-07 22:08:49', '2026-12-07 22:08:50', '2026-12-07 22:09:19', NULL, 1),
(401, 126, 16, NULL, NULL, 1, 25000.00, 'da_phuc_vu', '2026-12-07 21:31:02', '2026-12-07 21:32:03', '2026-12-07 21:32:04', '2026-12-07 22:09:19', NULL, 1),
(402, 126, 16, NULL, NULL, 1, 25000.00, 'da_phuc_vu', '2026-12-07 21:31:25', '2026-12-07 21:31:35', '2026-12-07 21:31:35', '2026-12-07 22:09:20', NULL, 1),
(403, 126, 16, NULL, NULL, 1, 25000.00, 'da_phuc_vu', '2026-12-07 21:31:25', '2026-12-07 21:31:34', '2026-12-07 21:31:36', '2026-12-07 22:09:21', NULL, 1),
(404, 127, 4, NULL, NULL, 1, 95000.00, 'da_phuc_vu', '2026-12-07 21:32:30', '2026-12-07 22:08:46', '2026-12-07 22:08:56', '2026-12-07 22:09:15', NULL, 1),
(405, 128, 22, NULL, 172, 1, 120000.00, 'da_phuc_vu', '2026-12-07 22:10:47', NULL, NULL, '2026-12-07 22:10:59', NULL, NULL),
(406, 128, 10, NULL, 173, 1, 95000.00, 'da_phuc_vu', '2026-12-07 22:10:47', NULL, NULL, '2026-12-07 22:11:00', NULL, NULL),
(407, 129, 10, NULL, 174, 1, 95000.00, 'da_phuc_vu', '2026-12-07 22:32:02', NULL, NULL, '2026-12-07 22:32:14', NULL, NULL),
(408, 129, 12, NULL, 175, 1, 75000.00, 'da_phuc_vu', '2026-12-07 22:32:02', NULL, NULL, '2026-12-07 22:32:16', NULL, NULL),
(409, 129, 2, NULL, 176, 1, 65000.00, 'da_phuc_vu', '2026-12-07 22:32:02', NULL, NULL, '2026-12-07 22:32:17', NULL, NULL),
(410, 125, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-07 22:42:44', '2026-12-07 22:42:54', '2026-12-07 22:42:54', '2026-12-07 22:43:17', NULL, 1),
(411, 130, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-07 22:45:10', '2026-12-07 22:45:45', '2026-12-07 22:45:45', '2026-12-07 22:48:08', NULL, 1),
(412, 130, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-07 22:45:10', '2026-12-07 22:45:46', '2026-12-07 22:45:47', '2026-12-07 22:48:08', NULL, 1),
(413, 131, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-07 22:48:30', '2026-12-07 22:48:47', '2026-12-07 22:48:48', '2026-12-07 22:49:17', NULL, 1),
(414, 132, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-08 17:01:47', '2026-12-08 17:03:07', '2026-12-08 17:03:08', '2026-12-08 17:04:11', NULL, 1),
(415, 132, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-08 17:01:47', '2026-12-08 17:03:09', '2026-12-08 17:03:09', '2026-12-08 17:04:12', NULL, 1),
(416, 132, 3, NULL, NULL, 1, 180000.00, 'da_phuc_vu', '2026-12-08 17:07:50', '2026-12-08 17:08:42', '2026-12-08 17:08:44', '2026-12-08 17:11:26', NULL, 1),
(417, 132, 3, NULL, NULL, 1, 180000.00, 'da_phuc_vu', '2026-12-08 17:12:00', '2026-12-08 17:12:13', '2026-12-08 17:12:14', '2026-12-08 17:12:35', NULL, 1),
(418, 133, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-09 00:56:34', '2026-12-09 00:56:38', '2026-12-09 00:56:39', '2026-12-09 00:56:47', NULL, 1),
(419, 134, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-09 17:43:06', '2026-12-09 17:43:38', '2026-12-09 17:43:39', '2026-12-09 17:43:46', NULL, 1),
(420, 134, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-09 17:43:06', '2026-12-09 17:43:40', '2026-12-09 17:43:41', '2026-12-09 17:43:47', NULL, 1),
(421, 135, 16, NULL, NULL, 1, 25000.00, 'da_phuc_vu', '2026-12-09 18:09:18', '2026-12-09 18:09:24', '2026-12-09 18:09:25', '2026-12-09 18:09:40', NULL, 1),
(422, 136, 16, NULL, NULL, 1, 25000.00, 'da_phuc_vu', '2026-12-09 18:19:26', '2026-12-09 18:19:37', '2026-12-09 18:19:37', '2026-12-09 18:19:41', NULL, 1),
(423, 137, 16, NULL, NULL, 1, 25000.00, 'da_phuc_vu', '2026-12-09 23:10:00', '2026-12-09 23:10:06', '2026-12-09 23:10:15', '2026-12-09 23:10:49', NULL, 1),
(424, 138, 3, NULL, NULL, 1, 180000.00, 'da_phuc_vu', '2026-12-09 23:28:23', '2026-12-09 23:28:27', '2026-12-09 23:28:29', '2026-12-09 23:28:37', NULL, 1),
(425, 139, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-09 23:34:44', '2026-12-09 23:35:33', '2026-12-09 23:35:36', '2026-12-09 23:35:51', NULL, 1),
(426, 140, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-10 00:20:55', '2026-12-10 00:21:02', '2026-12-10 00:21:04', '2026-12-10 00:21:10', NULL, 1),
(427, 140, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-10 00:33:04', '2026-12-10 00:33:08', '2026-12-10 00:33:10', '2026-12-10 00:33:23', NULL, 1),
(428, 140, 6, NULL, NULL, 1, 105000.00, 'cho_che_bien', '2026-12-10 00:33:04', NULL, NULL, NULL, NULL, 1),
(429, 141, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-10 00:34:41', '2026-12-10 00:34:45', '2026-12-10 00:34:47', '2026-12-10 00:35:03', NULL, 1),
(430, 141, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-10 00:34:41', '2026-12-10 00:34:54', '2026-12-10 00:34:54', '2026-12-10 00:35:04', NULL, 1),
(431, 142, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-15 21:36:04', '2026-12-15 21:36:55', '2026-12-15 21:37:02', '2026-12-17 16:52:54', NULL, 1),
(432, 142, 3, NULL, NULL, 1, 180000.00, 'da_phuc_vu', '2026-12-15 21:36:04', '2026-12-15 21:39:49', '2026-12-15 21:39:53', '2026-12-17 16:52:55', NULL, 1),
(433, 142, 15, NULL, NULL, 1, 40000.00, 'da_phuc_vu', '2026-12-15 21:36:04', '2026-12-15 21:37:05', '2026-12-15 21:37:09', '2026-12-17 16:52:55', NULL, 1),
(434, 143, 16, NULL, 183, 1, 25000.00, 'da_phuc_vu', '2026-12-21 15:38:19', NULL, NULL, '2026-12-21 15:38:57', NULL, NULL),
(435, 143, 15, NULL, NULL, 1, 40000.00, 'da_phuc_vu', '2026-12-21 15:39:31', '2026-12-21 15:39:35', '2026-12-21 15:39:37', '2026-12-21 15:39:47', NULL, 1),
(436, 143, 9, NULL, NULL, 1, 110000.00, 'da_phuc_vu', '2026-12-21 15:43:16', '2026-12-21 15:43:25', '2026-12-21 15:43:25', '2026-12-21 15:43:53', NULL, 1),
(437, 143, 9, NULL, NULL, 1, 110000.00, 'da_phuc_vu', '2026-12-21 15:43:16', '2026-12-21 15:43:24', '2026-12-21 15:43:24', '2026-12-21 15:43:54', NULL, 1),
(438, 143, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-21 15:43:16', '2026-12-21 15:43:22', '2026-12-21 15:43:23', '2026-12-21 15:43:55', NULL, 1),
(439, 144, 15, NULL, NULL, 1, 40000.00, 'da_phuc_vu', '2026-12-21 16:05:01', '2026-12-21 16:05:05', '2026-12-21 16:05:08', '2026-12-21 16:05:31', NULL, 1),
(440, 145, 15, NULL, NULL, 1, 40000.00, 'da_phuc_vu', '2026-12-21 20:02:07', '2026-12-21 20:02:24', '2026-12-21 20:02:25', '2026-12-21 20:02:56', NULL, 1),
(441, 145, 6, NULL, NULL, 1, 105000.00, 'da_phuc_vu', '2026-12-21 20:04:00', '2026-12-21 20:04:53', '2026-12-21 20:04:53', '2026-12-21 20:05:02', NULL, NULL),
(442, 145, 2, NULL, NULL, 1, 65000.00, 'da_phuc_vu', '2026-12-21 20:04:00', '2026-12-21 20:04:51', '2026-12-21 20:04:52', '2026-12-21 20:05:03', NULL, NULL),
(443, 145, 2, NULL, NULL, 1, 65000.00, 'da_phuc_vu', '2026-12-21 20:15:02', '2026-12-21 20:15:08', '2026-12-21 20:15:08', '2026-12-21 20:15:37', NULL, 1),
(444, 145, 16, NULL, NULL, 1, 25000.00, 'da_phuc_vu', '2026-12-21 20:16:11', '2026-12-21 20:16:15', '2026-12-21 20:16:16', '2026-12-21 20:16:26', NULL, NULL),
(445, 145, 9, NULL, NULL, 1, 110000.00, 'da_phuc_vu', '2026-12-21 20:21:25', '2026-12-21 20:21:29', '2026-12-21 20:21:30', '2026-12-21 20:21:38', NULL, NULL),
(446, 145, 2, NULL, NULL, 1, 65000.00, 'da_phuc_vu', '2026-12-21 20:30:26', '2026-12-21 20:30:39', '2026-12-21 20:30:40', '2026-12-21 20:30:52', 3, 1),
(447, 145, 2, NULL, NULL, 1, 65000.00, 'da_phuc_vu', '2026-12-21 20:30:26', '2026-12-21 20:30:38', '2026-12-21 20:30:39', '2026-12-21 20:30:54', 3, 1),
(448, 146, 15, NULL, NULL, 1, 40000.00, 'da_phuc_vu', '2026-12-21 20:31:20', '2026-12-21 20:31:24', '2026-12-21 20:31:25', '2026-12-21 20:31:35', 3, 1),
(449, 146, 15, NULL, NULL, 1, 40000.00, 'da_phuc_vu', '2026-12-21 20:43:17', '2026-12-21 20:43:23', '2026-12-21 20:43:23', '2026-12-21 20:43:37', NULL, 1),
(450, 146, 15, NULL, NULL, 1, 40000.00, 'da_phuc_vu', '2026-12-21 20:51:32', '2026-12-21 20:51:38', '2026-12-21 20:51:38', '2026-12-21 20:58:35', 3, 1),
(451, 146, 15, NULL, NULL, 1, 40000.00, 'da_phuc_vu', '2026-12-21 20:58:25', '2026-12-21 20:58:28', '2026-12-21 20:58:29', '2026-12-21 20:58:36', 3, 1),
(452, 147, 9, NULL, NULL, 1, 110000.00, 'da_phuc_vu', '2026-12-21 21:30:28', '2026-12-21 21:30:35', '2026-12-21 21:30:35', '2026-12-21 21:30:40', 3, 1),
(453, 147, 9, NULL, NULL, 1, 110000.00, 'da_phuc_vu', '2026-12-21 21:30:28', '2026-12-21 21:30:34', '2026-12-21 21:30:34', '2026-12-21 21:30:41', 3, 1),
(454, 147, 9, NULL, NULL, 1, 110000.00, 'da_phuc_vu', '2026-12-21 21:30:28', '2026-12-21 21:30:33', '2026-12-21 21:30:33', '2026-12-21 21:30:42', 3, 1),
(455, 147, 9, NULL, NULL, 1, 110000.00, 'da_phuc_vu', '2026-12-21 21:30:28', '2026-12-21 21:30:32', '2026-12-21 21:30:32', '2026-12-21 21:30:43', 3, 1),
(456, 148, 9, NULL, NULL, 1, 110000.00, 'cho_che_bien', '2026-12-21 22:16:45', NULL, NULL, NULL, NULL, 1),
(457, 148, 9, NULL, NULL, 1, 110000.00, 'cho_che_bien', '2026-12-21 22:16:45', NULL, NULL, NULL, NULL, 1),
(458, 148, 9, NULL, NULL, 1, 110000.00, 'cho_che_bien', '2026-12-21 22:16:45', NULL, NULL, NULL, NULL, 1),
(459, 148, 9, NULL, NULL, 1, 110000.00, 'cho_che_bien', '2026-12-21 22:16:45', NULL, NULL, NULL, NULL, 1),
(460, 148, 9, NULL, NULL, 1, 110000.00, 'cho_che_bien', '2026-12-21 22:16:45', NULL, NULL, NULL, NULL, 1),
(461, 148, 9, NULL, NULL, 1, 110000.00, 'cho_che_bien', '2026-12-21 22:16:45', NULL, NULL, NULL, NULL, 1),
(468, 153, 3, 3, 185, 1, 300000.00, 'da_phuc_vu', '2026-12-23 22:31:03', NULL, NULL, '2026-12-23 22:31:13', NULL, NULL),
(469, 153, 6, 3, 185, 1, 0.00, 'da_phuc_vu', '2026-12-23 22:31:03', NULL, NULL, '2026-12-23 22:31:14', NULL, NULL),
(470, 153, 15, 3, 185, 1, 0.00, 'da_phuc_vu', '2026-12-23 22:31:03', NULL, NULL, '2026-12-23 22:31:15', NULL, NULL),
(471, 153, 16, 3, 185, 1, 0.00, 'da_phuc_vu', '2026-12-23 22:31:03', NULL, NULL, '2026-12-23 22:31:16', NULL, NULL),
(472, 153, 23, NULL, NULL, 1, 25000.00, 'da_phuc_vu', '2026-12-23 22:40:22', '2026-12-23 22:40:32', '2026-12-23 22:40:33', '2026-12-23 22:40:52', 3, 1),
(473, 153, 13, NULL, NULL, 1, 45000.00, 'da_phuc_vu', '2026-12-23 22:41:20', '2026-12-23 22:41:27', '2026-12-23 22:50:21', '2026-12-23 22:50:48', 3, 1),
(474, 153, 13, NULL, NULL, 1, 45000.00, 'da_phuc_vu', '2026-12-23 22:43:06', '2026-12-23 22:43:10', '2026-12-23 22:50:21', '2026-12-23 22:50:34', 3, 1),
(475, 154, 13, NULL, 186, 1, 45000.00, 'da_phuc_vu', '2026-12-23 22:55:22', NULL, NULL, '2026-12-23 22:55:32', NULL, NULL),
(476, 154, 13, NULL, NULL, 1, 45000.00, 'da_phuc_vu', '2026-12-23 22:55:38', '2026-12-23 22:55:46', '2026-12-23 22:55:47', '2026-12-23 22:56:11', 3, 1),
(477, 156, 13, NULL, 187, 1, 45000.00, 'da_phuc_vu', '2026-12-24 15:02:22', NULL, NULL, '2026-12-24 15:02:31', NULL, NULL),
(478, 156, 14, NULL, NULL, 1, 45000.00, 'da_phuc_vu', '2026-12-24 15:04:22', '2026-12-24 15:04:27', '2026-12-24 15:04:28', '2026-12-24 15:05:00', 3, 1),
(479, 156, 14, NULL, NULL, 1, 45000.00, 'da_phuc_vu', '2026-12-24 15:07:08', '2026-12-24 15:07:27', '2026-12-24 15:07:28', '2026-12-24 15:23:22', 3, 1),
(480, 156, 14, NULL, NULL, 1, 45000.00, 'da_phuc_vu', '2026-12-24 15:07:08', '2026-12-24 15:07:26', '2026-12-24 15:07:26', '2026-12-24 15:23:23', 3, 1);

--
-- Triggers `chi_tiet_goi_mon`
--
DROP TRIGGER IF EXISTS `trg_ct_goi_mon_truoc_sua`;
DELIMITER $$
CREATE TRIGGER `trg_ct_goi_mon_truoc_sua` BEFORE UPDATE ON `chi_tiet_goi_mon` FOR EACH ROW BEGIN
  IF NEW.trang_thai = 'dang_che_bien' AND OLD.trang_thai = 'cho_che_bien' THEN
    SET NEW.gio_bat_dau_che_bien = IFNULL(NEW.gio_bat_dau_che_bien, NOW());
  END IF;
  IF NEW.trang_thai = 'hoan_thanh' AND OLD.trang_thai <> 'hoan_thanh' THEN
    SET NEW.gio_hoan_thanh = IFNULL(NEW.gio_hoan_thanh, NOW());
  END IF;
  IF NEW.trang_thai = 'da_phuc_vu' AND OLD.trang_thai <> 'da_phuc_vu' THEN
    SET NEW.gio_phuc_vu = IFNULL(NEW.gio_phuc_vu, NOW());
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `chi_tiet_phieu_nhap`
--

DROP TABLE IF EXISTS `chi_tiet_phieu_nhap`;
CREATE TABLE IF NOT EXISTS `chi_tiet_phieu_nhap` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `phieu_nhap_id` int UNSIGNED NOT NULL,
  `nguyen_lieu_id` int UNSIGNED NOT NULL,
  `so_luong` decimal(12,3) NOT NULL,
  `so_luong_con` decimal(12,3) NOT NULL DEFAULT '0.000',
  `don_gia` decimal(12,2) NOT NULL DEFAULT '0.00',
  `han_su_dung` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `phieu_nhap_id` (`phieu_nhap_id`),
  KEY `nguyen_lieu_id` (`nguyen_lieu_id`)
) ENGINE=InnoDB AUTO_INCREMENT=70 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `chi_tiet_phieu_nhap`
--

INSERT INTO `chi_tiet_phieu_nhap` (`id`, `phieu_nhap_id`, `nguyen_lieu_id`, `so_luong`, `so_luong_con`, `don_gia`, `han_su_dung`) VALUES
(44, 57, 12, 10.000, 0.000, 10000.00, '2026-12-06'),
(45, 58, 12, 5.000, 0.000, 10000.00, '2026-12-06'),
(46, 59, 2, 5.000, 0.000, 150000.00, '2026-12-04'),
(47, 60, 4, 10.000, 7.300, 10000.00, '2026-12-30'),
(48, 61, 8, 5.000, 3.350, 10000.00, '2027-02-07'),
(49, 62, 10, 10.000, 8.610, 3000.00, '2027-01-31'),
(50, 63, 1, 50.000, 44.100, 30000.00, '2027-02-28'),
(51, 64, 7, 50.000, 0.000, 10000.00, '2026-12-06'),
(52, 65, 9, 50.000, 50.000, 7000.00, NULL),
(53, 66, 9, 10.000, 8.880, 70000.00, '2027-02-28'),
(54, 67, 5, 10.000, 0.000, 12000.00, '2026-12-03'),
(55, 68, 11, 50.000, 0.000, 10000.00, '2026-12-06'),
(56, 69, 3, 20.000, 0.000, 250000.00, '2026-12-06'),
(57, 70, 12, 3.000, 0.000, 15000.00, '2026-12-02'),
(58, 71, 12, 10.000, 0.000, 10000.00, '2026-12-20'),
(59, 72, 7, 5.000, 0.000, 15000.00, '2026-12-13'),
(60, 73, 5, 10.000, 0.000, 13000.00, '2026-12-13'),
(61, 74, 11, 20.000, 20.000, 120000.00, '2026-12-31'),
(62, 75, 3, 20.000, 18.900, 250000.00, '2026-12-27'),
(63, 76, 2, 20.000, 0.000, 150000.00, '2026-12-19'),
(64, 77, 7, 10.000, 0.000, 10000.00, '2026-12-19'),
(65, 78, 5, 10.000, 0.000, 10000.00, '2026-12-16'),
(66, 79, 12, 10.000, 9.500, 15000.00, '2026-12-31'),
(67, 80, 7, 10.000, 9.965, 10000.00, '2026-12-31'),
(68, 81, 5, 10.000, 9.400, 20000.00, '2026-12-31'),
(69, 82, 2, 20.000, 19.750, 120000.00, '2026-12-31');

--
-- Triggers `chi_tiet_phieu_nhap`
--
DROP TRIGGER IF EXISTS `trg_ct_nhap_sau_them`;
DELIMITER $$
CREATE TRIGGER `trg_ct_nhap_sau_them` AFTER INSERT ON `chi_tiet_phieu_nhap` FOR EACH ROW BEGIN
  UPDATE nguyen_lieu
     SET so_luong_ton = so_luong_ton + NEW.so_luong,
         gia_nhap     = NEW.don_gia
   WHERE id = NEW.nguyen_lieu_id;
  UPDATE phieu_nhap_kho
     SET tong_tien = tong_tien + NEW.so_luong * NEW.don_gia
   WHERE id = NEW.phieu_nhap_id;
END
$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_ct_nhap_truoc_them`;
DELIMITER $$
CREATE TRIGGER `trg_ct_nhap_truoc_them` BEFORE INSERT ON `chi_tiet_phieu_nhap` FOR EACH ROW BEGIN
  SET NEW.so_luong_con = NEW.so_luong;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `chi_tiet_phieu_xuat`
--

DROP TABLE IF EXISTS `chi_tiet_phieu_xuat`;
CREATE TABLE IF NOT EXISTS `chi_tiet_phieu_xuat` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `phieu_xuat_id` int UNSIGNED NOT NULL,
  `nguyen_lieu_id` int UNSIGNED NOT NULL,
  `chi_tiet_nhap_id` int UNSIGNED DEFAULT NULL,
  `so_luong` decimal(12,3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `phieu_xuat_id` (`phieu_xuat_id`),
  KEY `nguyen_lieu_id` (`nguyen_lieu_id`),
  KEY `idx_ct_xuat_nhap` (`chi_tiet_nhap_id`)
) ENGINE=InnoDB AUTO_INCREMENT=458 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `chi_tiet_phieu_xuat`
--

INSERT INTO `chi_tiet_phieu_xuat` (`id`, `phieu_xuat_id`, `nguyen_lieu_id`, `chi_tiet_nhap_id`, `so_luong`) VALUES
(160, 100, 12, 44, 5.000),
(161, 101, 8, NULL, 0.030),
(162, 101, 9, NULL, 0.025),
(163, 101, 10, NULL, 0.015),
(164, 102, 8, NULL, 0.030),
(165, 102, 9, NULL, 0.025),
(166, 102, 10, NULL, 0.015),
(167, 103, 1, NULL, 0.150),
(168, 103, 7, NULL, 0.005),
(169, 104, 2, NULL, 0.050),
(170, 104, 7, NULL, 0.005),
(171, 105, 1, NULL, 0.400),
(172, 105, 7, NULL, 0.010),
(173, 106, 10, NULL, 0.030),
(174, 107, 10, NULL, 0.030),
(175, 108, 8, NULL, 0.030),
(176, 108, 9, NULL, 0.025),
(177, 108, 10, NULL, 0.015),
(178, 109, 10, NULL, 0.030),
(179, 110, 8, NULL, 0.030),
(180, 110, 9, NULL, 0.025),
(181, 110, 10, NULL, 0.015),
(182, 111, 8, NULL, 0.030),
(183, 111, 9, NULL, 0.025),
(184, 111, 10, NULL, 0.015),
(185, 112, 1, NULL, 0.400),
(186, 112, 7, NULL, 0.010),
(187, 113, 1, NULL, 0.400),
(188, 113, 7, NULL, 0.010),
(189, 114, 1, NULL, 0.400),
(190, 114, 7, NULL, 0.010),
(191, 115, 8, NULL, 0.030),
(192, 115, 9, NULL, 0.025),
(193, 115, 10, NULL, 0.015),
(194, 116, 3, NULL, 0.500),
(195, 116, 5, NULL, 0.499),
(196, 117, 4, NULL, 0.150),
(197, 117, 7, NULL, 0.005),
(198, 118, 2, NULL, 0.050),
(199, 118, 7, NULL, 0.005),
(200, 119, 8, NULL, 0.030),
(201, 120, 4, NULL, 0.250),
(202, 120, 7, NULL, 0.010),
(203, 120, 9, NULL, 0.030),
(204, 120, 10, NULL, 0.010),
(205, 121, 8, NULL, 0.030),
(206, 121, 9, NULL, 0.025),
(207, 121, 10, NULL, 0.015),
(208, 122, 3, NULL, 0.500),
(209, 122, 5, NULL, 0.499),
(210, 123, 3, NULL, 0.200),
(211, 123, 7, NULL, 0.010),
(212, 123, 8, NULL, 0.015),
(213, 124, 4, NULL, 0.150),
(214, 124, 7, NULL, 0.005),
(215, 125, 4, NULL, 0.250),
(216, 125, 7, NULL, 0.010),
(217, 125, 9, NULL, 0.030),
(218, 125, 10, NULL, 0.010),
(219, 126, 4, NULL, 0.250),
(220, 126, 7, NULL, 0.010),
(221, 126, 9, NULL, 0.030),
(222, 126, 10, NULL, 0.010),
(223, 127, 3, NULL, 0.200),
(224, 127, 7, NULL, 0.010),
(225, 127, 8, NULL, 0.015),
(226, 128, 4, NULL, 0.150),
(227, 128, 7, NULL, 0.005),
(228, 129, 3, NULL, 0.500),
(229, 129, 5, NULL, 0.499),
(230, 130, 3, NULL, 0.200),
(231, 130, 7, NULL, 0.010),
(232, 130, 8, NULL, 0.015),
(233, 131, 4, NULL, 0.150),
(234, 131, 7, NULL, 0.005),
(235, 132, 4, NULL, 0.150),
(236, 132, 7, NULL, 0.005),
(237, 133, 3, NULL, 0.500),
(238, 133, 5, NULL, 0.499),
(239, 134, 4, NULL, 0.150),
(240, 134, 7, NULL, 0.005),
(241, 135, 1, NULL, 0.150),
(242, 135, 8, NULL, 0.015),
(243, 136, 3, NULL, 0.200),
(244, 136, 7, NULL, 0.010),
(245, 136, 8, NULL, 0.015),
(246, 137, 4, NULL, 0.150),
(247, 137, 7, NULL, 0.005),
(248, 138, 10, NULL, 0.100),
(249, 138, 12, NULL, 0.500),
(250, 139, 3, NULL, 0.400),
(251, 139, 7, NULL, 0.020),
(252, 139, 8, NULL, 0.030),
(253, 140, 2, NULL, 0.050),
(254, 140, 7, NULL, 0.005),
(255, 141, 8, NULL, 0.030),
(256, 142, 1, NULL, 0.150),
(257, 142, 2, NULL, 0.050),
(258, 142, 7, NULL, 0.010),
(259, 143, 8, NULL, 0.030),
(260, 143, 9, NULL, 0.025),
(261, 143, 10, NULL, 0.015),
(262, 144, 8, NULL, 0.030),
(263, 144, 9, NULL, 0.025),
(264, 144, 10, NULL, 0.015),
(265, 145, 12, 44, 4.500),
(266, 145, 12, 45, 0.500),
(267, 146, 12, 45, 4.500),
(268, 147, 8, NULL, 0.030),
(269, 147, 9, NULL, 0.025),
(270, 147, 10, NULL, 0.015),
(271, 148, 8, NULL, 0.030),
(272, 148, 9, NULL, 0.025),
(273, 148, 10, NULL, 0.015),
(274, 149, 4, NULL, 0.250),
(275, 149, 7, NULL, 0.010),
(276, 149, 9, NULL, 0.030),
(277, 149, 10, NULL, 0.010),
(278, 150, 1, NULL, 0.400),
(279, 150, 7, NULL, 0.010),
(280, 151, 8, NULL, 0.030),
(281, 151, 9, NULL, 0.025),
(282, 151, 10, NULL, 0.015),
(283, 152, 8, NULL, 0.030),
(284, 152, 9, NULL, 0.025),
(285, 152, 10, NULL, 0.015),
(286, 168, 10, 49, 0.030),
(287, 168, 10, NULL, 0.030),
(288, 169, 10, 49, 0.030),
(289, 169, 10, NULL, 0.030),
(290, 170, 10, 49, 0.030),
(291, 170, 10, NULL, 0.030),
(292, 171, 5, 54, 8.004),
(293, 172, 11, 55, 50.000),
(294, 173, 3, 56, 16.800),
(295, 174, 2, 46, 4.800),
(296, 175, 7, 51, 49.785),
(297, 176, 4, 47, 0.250),
(298, 176, 7, 59, 0.010),
(299, 176, 9, 53, 0.030),
(300, 176, 10, 49, 0.010),
(301, 177, 4, 47, 0.250),
(302, 177, 7, 59, 0.010),
(303, 177, 9, 53, 0.030),
(304, 177, 10, 49, 0.010),
(305, 178, 3, 62, 0.200),
(306, 178, 7, 59, 0.010),
(307, 178, 8, 48, 0.015),
(308, 179, 1, 50, 0.400),
(309, 179, 7, 59, 0.010),
(310, 180, 3, NULL, 0.500),
(311, 180, 5, NULL, 0.499),
(312, 181, 3, NULL, 0.200),
(313, 181, 7, NULL, 0.010),
(314, 181, 8, NULL, 0.015),
(315, 182, 3, 62, 0.200),
(316, 182, 7, 59, 0.010),
(317, 182, 8, 48, 0.015),
(318, 183, 4, 47, 0.150),
(319, 183, 7, 59, 0.005),
(320, 184, 1, 50, 0.150),
(321, 184, 8, 48, 0.015),
(322, 185, 8, 48, 0.030),
(323, 185, 9, 53, 0.025),
(324, 185, 10, 49, 0.015),
(325, 186, 8, 48, 0.030),
(326, 186, 9, 53, 0.025),
(327, 186, 10, 49, 0.015),
(328, 187, 8, 48, 0.030),
(329, 187, 9, 53, 0.025),
(330, 187, 10, 49, 0.015),
(331, 188, 8, 48, 0.030),
(332, 188, 9, 53, 0.025),
(333, 188, 10, 49, 0.015),
(334, 189, 10, 49, 0.030),
(335, 190, 8, 48, 0.030),
(336, 190, 9, 53, 0.025),
(337, 190, 10, 49, 0.015),
(338, 191, 8, 48, 0.030),
(339, 191, 9, 53, 0.025),
(340, 191, 10, 49, 0.015),
(341, 192, 1, 50, 0.400),
(342, 192, 7, 59, 0.010),
(343, 193, 1, 50, 0.400),
(344, 193, 7, 59, 0.010),
(345, 194, 8, 48, 0.030),
(346, 194, 9, 53, 0.025),
(347, 194, 10, 49, 0.015),
(348, 195, 8, 48, 0.030),
(349, 195, 9, 53, 0.025),
(350, 195, 10, 49, 0.015),
(351, 196, 8, 48, 0.030),
(352, 196, 9, 53, 0.025),
(353, 196, 10, 49, 0.015),
(354, 197, 10, 49, 0.030),
(355, 198, 10, 49, 0.030),
(356, 199, 10, 49, 0.030),
(357, 200, 1, 50, 0.400),
(358, 200, 7, 59, 0.010),
(359, 201, 8, 48, 0.030),
(360, 201, 9, 53, 0.025),
(361, 201, 10, 49, 0.015),
(362, 202, 8, 48, 0.030),
(363, 202, 9, 53, 0.025),
(364, 202, 10, 49, 0.015),
(365, 203, 8, 48, 0.030),
(366, 203, 9, 53, 0.025),
(367, 203, 10, 49, 0.015),
(368, 204, 8, 48, 0.030),
(369, 204, 9, 53, 0.025),
(370, 204, 10, 49, 0.015),
(371, 205, 8, 48, 0.030),
(372, 205, 9, 53, 0.025),
(373, 205, 10, 49, 0.015),
(374, 206, 8, 48, 0.030),
(375, 206, 9, 53, 0.025),
(376, 206, 10, 49, 0.015),
(377, 211, 8, 48, 0.030),
(378, 222, 7, 59, 4.905),
(379, 223, 5, 60, 9.501),
(380, 224, 1, 50, 0.400),
(381, 224, 7, 64, 0.010),
(382, 225, 2, 63, 0.050),
(383, 225, 7, 64, 0.005),
(384, 226, 10, 49, 0.030),
(385, 227, 8, 48, 0.030),
(386, 228, 8, 48, 0.030),
(387, 228, 9, 53, 0.025),
(388, 228, 10, 49, 0.015),
(389, 229, 9, 53, 0.020),
(390, 229, 10, 49, 0.020),
(391, 230, 9, 53, 0.020),
(392, 230, 10, 49, 0.020),
(393, 231, 8, 48, 0.030),
(394, 232, 8, 48, 0.030),
(395, 233, 1, 50, 0.150),
(396, 233, 8, 48, 0.015),
(397, 234, 8, 48, 0.030),
(398, 234, 9, 53, 0.025),
(399, 234, 10, 49, 0.015),
(400, 235, 1, 50, 0.150),
(401, 235, 8, 48, 0.015),
(402, 236, 10, 49, 0.030),
(403, 237, 9, 53, 0.020),
(404, 237, 10, 49, 0.020),
(405, 238, 1, 50, 0.150),
(406, 238, 8, 48, 0.015),
(407, 239, 1, 50, 0.150),
(408, 239, 8, 48, 0.015),
(409, 240, 8, 48, 0.030),
(410, 241, 8, 48, 0.030),
(411, 242, 8, 48, 0.030),
(412, 243, 8, 48, 0.030),
(413, 244, 9, 53, 0.020),
(414, 244, 10, 49, 0.020),
(415, 245, 9, 53, 0.020),
(416, 245, 10, 49, 0.020),
(417, 246, 9, 53, 0.020),
(418, 246, 10, 49, 0.020),
(419, 247, 9, 53, 0.020),
(420, 247, 10, 49, 0.020),
(421, 248, 8, 48, 0.030),
(422, 249, 8, 48, 0.030),
(423, 250, 8, 48, 0.030),
(424, 250, 9, 53, 0.025),
(425, 250, 10, 49, 0.015),
(426, 251, 12, 58, 10.000),
(427, 252, 7, 64, 9.985),
(428, 253, 5, 65, 10.000),
(429, 254, 2, 63, 19.950),
(430, 255, 1, 50, 0.400),
(431, 255, 7, 67, 0.010),
(432, 255, 8, 48, 0.060),
(433, 255, 9, 53, 0.025),
(434, 255, 10, 49, 0.045),
(435, 256, 10, 49, 0.030),
(436, 257, 1, 50, 0.150),
(437, 257, 8, 48, 0.015),
(438, 258, 1, 50, 0.150),
(439, 258, 8, 48, 0.015),
(440, 259, 10, 49, 0.100),
(441, 259, 12, 66, 0.500),
(442, 260, 2, 69, 0.050),
(443, 260, 7, 67, 0.005),
(444, 261, 2, 69, 0.050),
(445, 261, 7, 67, 0.005),
(446, 262, 2, 69, 0.050),
(447, 262, 7, 67, 0.005),
(448, 263, 2, 69, 0.050),
(449, 263, 7, 67, 0.005),
(450, 264, 2, 69, 0.050),
(451, 264, 7, 67, 0.005),
(452, 265, 5, 68, 0.200),
(453, 265, 8, 48, 0.015),
(454, 266, 5, 68, 0.200),
(455, 266, 8, 48, 0.015),
(456, 267, 5, 68, 0.200),
(457, 267, 8, 48, 0.015);

--
-- Triggers `chi_tiet_phieu_xuat`
--
DROP TRIGGER IF EXISTS `trg_ct_xuat_sau_them`;
DELIMITER $$
CREATE TRIGGER `trg_ct_xuat_sau_them` AFTER INSERT ON `chi_tiet_phieu_xuat` FOR EACH ROW BEGIN
  DECLARE v_can DECIMAL(12,3);
  DECLARE v_id INT UNSIGNED;
  DECLARE v_con DECIMAL(12,3);
  DECLARE v_tru DECIMAL(12,3);
  DECLARE done INT DEFAULT 0;

  DECLARE cur CURSOR FOR
    SELECT id, so_luong_con
    FROM chi_tiet_phieu_nhap
    WHERE nguyen_lieu_id = NEW.nguyen_lieu_id
      AND so_luong_con > 0
    ORDER BY han_su_dung IS NULL, han_su_dung, id;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;

  UPDATE nguyen_lieu
     SET so_luong_ton = so_luong_ton - NEW.so_luong
   WHERE id = NEW.nguyen_lieu_id;

  IF NEW.chi_tiet_nhap_id IS NOT NULL THEN
    UPDATE chi_tiet_phieu_nhap
       SET so_luong_con = GREATEST(so_luong_con - NEW.so_luong, 0)
     WHERE id = NEW.chi_tiet_nhap_id;
  ELSE
    SET v_can = NEW.so_luong;
    OPEN cur;
    lap_lo: LOOP
      FETCH cur INTO v_id, v_con;
      IF done = 1 OR v_can <= 0 THEN
        LEAVE lap_lo;
      END IF;
      SET v_tru = LEAST(v_con, v_can);
      UPDATE chi_tiet_phieu_nhap
         SET so_luong_con = so_luong_con - v_tru
       WHERE id = v_id;
      SET v_can = v_can - v_tru;
    END LOOP;
    CLOSE cur;
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `combo`
--

DROP TABLE IF EXISTS `combo`;
CREATE TABLE IF NOT EXISTS `combo` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_combo` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ten` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mo_ta` text COLLATE utf8mb4_unicode_ci,
  `gia` decimal(12,2) NOT NULL,
  `hinh_anh` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `trang_thai` enum('dang_ban','ngung_kinh_doanh') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'dang_ban',
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_combo_ma` (`ma_combo`),
  KEY `idx_combo_trang_thai` (`trang_thai`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `combo`
--

INSERT INTO `combo` (`id`, `ma_combo`, `ten`, `mo_ta`, `gia`, `hinh_anh`, `trang_thai`, `ngay_tao`, `ngay_cap_nhat`) VALUES
(2, 'COMBO003', 'Combo 55k', 'Combo dành cho 1 người', 55000.00, 'https://simg.zalopay.com.vn/zlp-website/assets/quan_com_que_10_8a1378ab21.jpg', 'dang_ban', '2026-11-04 18:45:31', '2026-11-12 22:22:11'),
(3, 'COMB00002', 'Dành cho 4 người', NULL, 300000.00, 'https://yentutunglam.com.vn/wp-content/uploads/2024/03/2R6A0022-1770x900.jpg', 'dang_ban', '2026-12-09 00:29:56', '2026-12-09 00:29:56');

-- --------------------------------------------------------

--
-- Table structure for table `danh_muc`
--

DROP TABLE IF EXISTS `danh_muc`;
CREATE TABLE IF NOT EXISTS `danh_muc` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ten` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mo_ta` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `thu_tu` int NOT NULL DEFAULT '0',
  `trang_thai` enum('hoat_dong','ngung_hoat_dong') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'hoat_dong',
  `khu_vuc_che_bien_id` int UNSIGNED DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ten` (`ten`),
  KEY `idx_danh_muc_khu_vuc` (`khu_vuc_che_bien_id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Danh mục món';

--
-- Dumping data for table `danh_muc`
--

INSERT INTO `danh_muc` (`id`, `ten`, `mo_ta`, `thu_tu`, `trang_thai`, `khu_vuc_che_bien_id`) VALUES
(1, 'Cơm niêu', 'Các món cơm niêu truyền thống', 1, 'hoat_dong', NULL),
(2, 'Món mặn', 'Các món ăn chính', 0, 'hoat_dong', NULL),
(3, 'Món kho', 'Các món kho đậm đà ê', 0, 'ngung_hoat_dong', NULL),
(4, 'Món xào', 'Các món rau củ và thịt xào.', 0, 'hoat_dong', NULL),
(5, 'Canh', 'Các món canh dùng kèm bữa cơm', 5, 'hoat_dong', NULL),
(6, 'Rau', 'Các món rau ăn kèm', 6, 'hoat_dong', NULL),
(7, 'Tráng miệng', 'Các món tráng miệng', 7, 'hoat_dong', NULL),
(8, 'Nước uống', 'Nước giải khát', 8, 'hoat_dong', NULL),
(9, 'Nước lọc', 'Nước lọc thanh mát', 0, 'ngung_hoat_dong', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `dat_ban`
--

DROP TABLE IF EXISTS `dat_ban`;
CREATE TABLE IF NOT EXISTS `dat_ban` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_dat_ban` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `khach_hang_id` int UNSIGNED DEFAULT NULL,
  `ten_khach` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `so_dien_thoai` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `khu_vuc_id` int UNSIGNED DEFAULT NULL,
  `ban_id` int UNSIGNED DEFAULT NULL,
  `thoi_gian_dat` datetime NOT NULL,
  `so_nguoi` tinyint UNSIGNED NOT NULL,
  `ghi_chu` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `trang_thai` enum('cho_xac_nhan','da_xac_nhan','da_huy','hoan_thanh','khong_den') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cho_xac_nhan',
  `nguoi_xu_ly_id` int UNSIGNED DEFAULT NULL,
  `ly_do_huy` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `thoi_gian_ket_thuc` datetime DEFAULT NULL,
  `phan_tram_coc` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tong_tien_mon` decimal(12,0) NOT NULL DEFAULT '0',
  `tien_coc` decimal(12,0) NOT NULL DEFAULT '0',
  `trang_thai_coc` enum('khong_yeu_cau','cho_thanh_toan','da_thanh_toan','het_han','da_hoan') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'khong_yeu_cau',
  `han_thanh_toan` datetime DEFAULT NULL,
  `thoi_gian_thanh_toan_coc` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_dat_ban` (`ma_dat_ban`),
  KEY `khach_hang_id` (`khach_hang_id`),
  KEY `khu_vuc_id` (`khu_vuc_id`),
  KEY `nguoi_xu_ly_id` (`nguoi_xu_ly_id`),
  KEY `idx_datban_gio` (`thoi_gian_dat`,`trang_thai`),
  KEY `idx_datban_ban` (`ban_id`,`thoi_gian_dat`)
) ENGINE=InnoDB AUTO_INCREMENT=114 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `dat_ban`
--

INSERT INTO `dat_ban` (`id`, `ma_dat_ban`, `khach_hang_id`, `ten_khach`, `so_dien_thoai`, `email`, `khu_vuc_id`, `ban_id`, `thoi_gian_dat`, `so_nguoi`, `ghi_chu`, `trang_thai`, `nguoi_xu_ly_id`, `ly_do_huy`, `ngay_tao`, `ngay_cap_nhat`, `thoi_gian_ket_thuc`, `phan_tram_coc`, `tong_tien_mon`, `tien_coc`, `trang_thai_coc`, `han_thanh_toan`, `thoi_gian_thanh_toan_coc`) VALUES
(106, 'DB7786874734291', 2, 'Anh Tuấn', '0359898732', 'ittuan155@gmail.com', 2, 23, '2026-12-21 15:00:00', 3, 'tổ chức sinh nhật', 'da_huy', NULL, 'Quá hạn đặt cọc.', '2026-12-21 00:14:34', '2026-12-21 00:35:31', '2026-12-21 17:00:00', 50.00, 25000, 12500, 'het_han', '2026-12-21 00:34:34', NULL),
(107, 'DB7787202581108', 2, 'Anh Tuấn', '0359898732', 'ittuan155@gmail.com', 2, 5, '2026-12-21 15:00:00', 2, NULL, 'da_huy', NULL, 'Quá hạn đặt cọc.', '2026-12-21 00:20:02', '2026-12-21 00:40:31', '2026-12-21 17:00:00', 50.00, 25000, 12500, 'het_han', '2026-12-21 00:40:02', NULL),
(108, 'DB7787882505176', 2, 'Anh Tuấn', '0359898732', 'ittuan155@gmail.com', 2, 22, '2026-12-21 16:00:00', 2, NULL, 'hoan_thanh', NULL, NULL, '2026-12-21 00:31:22', '2026-12-21 15:38:19', '2026-12-21 18:00:00', 50.00, 25000, 12500, 'da_thanh_toan', '2026-12-21 00:51:22', '2026-12-21 00:31:43'),
(109, 'DB8035858113451', 2, 'tuan', '0359898732', 'voanhtuan280804@gmail.com', 3, 4, '2026-12-23 22:00:00', 2, NULL, 'hoan_thanh', NULL, NULL, '2026-12-23 21:24:18', '2026-12-23 22:07:37', '2026-12-24 00:00:00', 50.00, 25000, 12500, 'da_thanh_toan', '2026-12-23 21:44:18', '2026-12-23 21:25:23'),
(110, 'DB8037491153797', 2, 'tuan', '0359898732', 'voanhtuan280804@gmail.com', 3, 24, '2026-12-23 22:30:00', 2, NULL, 'hoan_thanh', NULL, NULL, '2026-12-23 21:51:31', '2026-12-23 22:51:50', '2026-12-24 00:30:00', 0.00, 300000, 0, 'khong_yeu_cau', NULL, NULL),
(111, 'DB8041211788633', NULL, 'tuan', '0359898732', 'voanhtuan280804@gmail.com', 3, 6, '2026-12-23 23:00:00', 2, 'tổ chức sinh nhtaaj', 'hoan_thanh', NULL, NULL, '2026-12-23 22:53:31', '2026-12-23 22:55:22', '2026-12-24 01:00:00', 10.00, 45000, 4500, 'da_thanh_toan', '2026-12-23 23:13:31', '2026-12-23 22:54:03'),
(112, 'DB8041271052725', NULL, 'tuan', '0359898732', 'voanhtuan280804@gmail.com', 3, 24, '2026-12-23 23:00:00', 2, NULL, 'hoan_thanh', NULL, NULL, '2026-12-23 22:54:31', '2026-12-23 22:55:15', '2026-12-24 01:00:00', 0.00, 0, 0, 'khong_yeu_cau', NULL, NULL),
(113, 'DB8095490643468', 2, 'tuan', '0359898732', 'voanhtuan280804@gmail.com', 3, 6, '2026-12-24 15:00:00', 2, 'tổ chức sinh nhật', 'hoan_thanh', NULL, NULL, '2026-12-24 13:58:10', '2026-12-24 15:02:22', '2026-12-24 17:00:00', 10.00, 45000, 4500, 'da_thanh_toan', '2026-12-24 14:18:10', '2026-12-24 14:01:26');

--
-- Triggers `dat_ban`
--
DROP TRIGGER IF EXISTS `trg_dat_ban_chan_huy_sau_che_bien`;
DELIMITER $$
CREATE TRIGGER `trg_dat_ban_chan_huy_sau_che_bien` BEFORE UPDATE ON `dat_ban` FOR EACH ROW BEGIN
  IF NEW.trang_thai IN ('da_huy', 'khong_den')
     AND OLD.trang_thai NOT IN ('da_huy', 'khong_den')
     AND EXISTS (
       SELECT 1
       FROM chi_tiet_dat_ban ct
       WHERE ct.dat_ban_id = OLD.id
         AND (
           ct.trang_thai IN ('dang_che_bien', 'hoan_thanh', 'da_chuyen_don')
           OR EXISTS (
             SELECT 1
             FROM phieu_xuat_kho px
             WHERE px.chi_tiet_dat_ban_id = ct.id
           )
           OR EXISTS (
             SELECT 1
             FROM chi_tiet_goi_mon ctgm
             WHERE ctgm.chi_tiet_dat_ban_id = ct.id
               AND ctgm.trang_thai IN (
                 'cho_che_bien', 'dang_che_bien', 'hoan_thanh', 'da_phuc_vu'
               )
           )
           OR EXISTS (
             SELECT 1
             FROM chi_tiet_goi_mon ctgm
             JOIN phieu_xuat_kho px2
               ON px2.chi_tiet_goi_mon_id = ctgm.id
             WHERE ctgm.chi_tiet_dat_ban_id = ct.id
           )
         )
       LIMIT 1
     )
  THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Đơn đã có món đang hoặc đã chế biến, không thể hủy/no-show.';
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `dinh_muc_mon`
--

DROP TABLE IF EXISTS `dinh_muc_mon`;
CREATE TABLE IF NOT EXISTS `dinh_muc_mon` (
  `mon_an_id` int UNSIGNED NOT NULL,
  `nguyen_lieu_id` int UNSIGNED NOT NULL,
  `so_luong` decimal(12,3) NOT NULL,
  PRIMARY KEY (`mon_an_id`,`nguyen_lieu_id`),
  KEY `nguyen_lieu_id` (`nguyen_lieu_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `dinh_muc_mon`
--

INSERT INTO `dinh_muc_mon` (`mon_an_id`, `nguyen_lieu_id`, `so_luong`) VALUES
(1, 1, 0.150),
(1, 7, 0.005),
(2, 1, 0.150),
(2, 8, 0.015),
(3, 1, 0.400),
(3, 7, 0.010),
(4, 4, 0.250),
(4, 7, 0.010),
(4, 9, 0.030),
(4, 10, 0.010),
(5, 2, 0.200),
(5, 9, 0.020),
(5, 10, 0.015),
(6, 8, 0.030),
(6, 9, 0.025),
(6, 10, 0.015),
(8, 2, 0.200),
(8, 9, 0.025),
(8, 10, 0.020),
(9, 9, 0.020),
(9, 10, 0.020),
(10, 3, 0.200),
(10, 7, 0.010),
(10, 8, 0.015),
(11, 5, 0.100),
(11, 6, 0.050),
(11, 8, 0.015),
(12, 4, 0.150),
(12, 7, 0.005),
(13, 2, 0.050),
(13, 7, 0.005),
(14, 5, 0.200),
(14, 8, 0.015),
(15, 8, 0.030),
(16, 10, 0.030),
(17, 6, 0.050),
(22, 3, 0.500),
(22, 5, 0.499),
(23, 10, 0.100),
(23, 12, 0.500);

-- --------------------------------------------------------

--
-- Table structure for table `don_goi_mon`
--

DROP TABLE IF EXISTS `don_goi_mon`;
CREATE TABLE IF NOT EXISTS `don_goi_mon` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_don` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `ban_id` int UNSIGNED NOT NULL,
  `dat_ban_id` int UNSIGNED DEFAULT NULL,
  `khach_hang_id` int UNSIGNED DEFAULT NULL,
  `nhan_vien_id` int UNSIGNED NOT NULL,
  `so_khach` tinyint UNSIGNED DEFAULT NULL,
  `trang_thai` enum('dang_mo','da_thanh_toan','da_huy') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'dang_mo',
  `ghi_chu` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `gio_mo` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `gio_dong` datetime DEFAULT NULL,
  `ban_dang_mo` int UNSIGNED GENERATED ALWAYS AS (if((`trang_thai` = _utf8mb4'dang_mo'),`ban_id`,NULL)) STORED,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_don` (`ma_don`),
  UNIQUE KEY `uq_don_ban_dang_mo` (`ban_dang_mo`),
  KEY `dat_ban_id` (`dat_ban_id`),
  KEY `khach_hang_id` (`khach_hang_id`),
  KEY `nhan_vien_id` (`nhan_vien_id`),
  KEY `idx_don_ban` (`ban_id`,`trang_thai`),
  KEY `idx_don_gio` (`gio_mo`)
) ENGINE=InnoDB AUTO_INCREMENT=158 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Đơn gọi món theo bàn';

--
-- Dumping data for table `don_goi_mon`
--

INSERT INTO `don_goi_mon` (`id`, `ma_don`, `ban_id`, `dat_ban_id`, `khach_hang_id`, `nhan_vien_id`, `so_khach`, `trang_thai`, `ghi_chu`, `gio_mo`, `gio_dong`) VALUES
(118, 'DON1796209607210643', 6, 94, NULL, 1, 2, 'da_thanh_toan', '', '2026-12-02 18:06:47', '2026-12-02 18:08:58'),
(119, 'DON1796209766811645', 25, 95, NULL, 1, 2, 'da_thanh_toan', '', '2026-12-02 18:09:26', '2026-12-02 18:21:58'),
(120, 'DON1796219753269928', 25, 96, NULL, 1, 2, 'da_thanh_toan', '', '2026-12-02 20:55:53', '2026-12-02 21:03:47'),
(121, 'DON1796220236436584', 25, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-02 21:03:56', '2026-12-02 21:04:54'),
(122, 'DON1796224984776501', 6, 97, NULL, 1, 2, 'da_thanh_toan', '', '2026-12-02 22:23:04', '2026-12-03 17:42:38'),
(123, 'DON1796294577003974', 3, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-03 17:42:57', '2026-12-03 17:44:07'),
(124, 'DON1796649935876311', 2, NULL, NULL, 1, 1, 'da_thanh_toan', 'không cay', '2026-12-07 20:25:35', '2026-12-07 22:45:00'),
(125, 'DON1796649965954186', 13, NULL, NULL, 1, 1, 'da_thanh_toan', 'ít cay, khobg hanh', '2026-12-07 20:26:05', '2026-12-07 22:44:53'),
(126, 'DON1796653343675709', 3, NULL, NULL, 1, 1, 'da_thanh_toan', 'ít cay', '2026-12-07 21:22:23', '2026-12-07 22:44:47'),
(127, 'DON1796653942902907', 14, NULL, NULL, 1, 1, 'da_thanh_toan', 'ítc ay', '2026-12-07 21:32:22', '2026-12-07 22:21:11'),
(128, 'DON1796656247737977', 6, 103, NULL, 1, 2, 'da_thanh_toan', '', '2026-12-07 22:10:47', '2026-12-07 22:18:18'),
(129, 'DON1796657522754849', 6, 104, NULL, 1, 2, 'da_thanh_toan', '', '2026-12-07 22:32:02', '2026-12-07 22:44:40'),
(130, 'DON1796658303837379', 3, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-07 22:45:03', '2026-12-07 23:39:43'),
(131, 'DON1796658503586660', 13, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-07 22:48:23', '2026-12-07 23:39:34'),
(133, 'DON1796752592625732', 13, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-09 00:56:32', '2026-12-09 00:57:08'),
(134, 'DON1796812984355265', 2, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-09 17:43:04', '2026-12-09 18:08:49'),
(136, 'DON1796815163159402', 2, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-09 18:19:23', '2026-12-09 18:20:59'),
(137, 'DON17968325958275', 27, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-09 23:09:55', '2026-12-09 23:23:18'),
(138, 'DON1796833700872597', 3, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-09 23:28:20', '2026-12-09 23:28:56'),
(139, 'DON1796834082553130', 2, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-09 23:34:42', '2026-12-09 23:36:08'),
(140, 'DON1796836852700670', 3, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-10 00:20:52', '2026-12-10 00:34:34'),
(141, 'DON1796837679843554', 3, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-10 00:34:39', '2026-12-10 00:36:12'),
(142, 'DON1797345322818614', 13, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-15 21:35:22', '2026-12-17 16:53:19'),
(143, 'DON1797842299769202', 22, 108, NULL, 1, 2, 'da_thanh_toan', '', '2026-12-21 15:38:19', '2026-12-21 15:52:55'),
(144, 'DON1797843899823976', 3, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-21 16:04:59', '2026-12-21 16:05:52'),
(145, 'DON1797858126201180', 3, NULL, NULL, 1, 1, 'da_thanh_toan', 'Không hành', '2026-12-21 20:02:06', '2026-12-21 21:29:36'),
(146, 'DON1797859878573477', 13, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-21 20:31:18', '2026-12-21 21:04:37'),
(147, 'DON1797863424299959', 13, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-21 21:30:24', '2026-12-22 21:27:38'),
(148, 'DON1797866201657236', 3, NULL, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-21 22:16:41', '2026-12-21 22:32:14'),
(150, 'DON1798037592598858', 6, 109, NULL, 1, 2, 'da_thanh_toan', ' [Đã gộp vào DON1798036605076398]', '2026-12-23 21:53:12', '2026-12-23 22:09:05'),
(151, 'DON179803986265592', 25, 110, NULL, 1, 2, 'da_huy', ' [Đã gộp vào DON1798040584867564]', '2026-12-23 22:31:02', '2026-12-23 22:51:50'),
(152, 'DON1798040478536869', 26, NULL, NULL, 1, 1, 'da_huy', ' [Đã gộp vào DON179803986265592]', '2026-12-23 22:41:18', '2026-12-23 22:41:44'),
(153, 'DON1798040584867564', 24, 110, NULL, 1, 1, 'da_thanh_toan', '', '2026-12-23 22:43:04', '2026-12-23 22:52:06'),
(154, 'DON1798041322579559', 6, 111, NULL, 1, 2, 'da_thanh_toan', '', '2026-12-23 22:55:22', '2026-12-23 22:57:17'),
(155, 'DON1798041336190200', 24, NULL, NULL, 1, 1, 'da_huy', ' [Đã gộp vào DON1798041322579559]', '2026-12-23 22:55:36', '2026-12-23 22:56:35'),
(156, 'DON1798099342009400', 6, 113, NULL, 1, 2, 'da_thanh_toan', '', '2026-12-24 15:02:22', '2026-12-24 15:59:09'),
(157, 'DON1798099611482303', 24, NULL, NULL, 1, 1, 'da_huy', 'ít cay [Đã gộp vào DON1798099342009400]', '2026-12-24 15:06:51', '2026-12-24 15:58:35');

-- --------------------------------------------------------

--
-- Table structure for table `giao_dich_coc`
--

DROP TABLE IF EXISTS `giao_dich_coc`;
CREATE TABLE IF NOT EXISTS `giao_dich_coc` (
  `id` int NOT NULL AUTO_INCREMENT,
  `sepay_id` bigint NOT NULL,
  `dat_ban_id` int UNSIGNED DEFAULT NULL,
  `hoa_don_id` int UNSIGNED DEFAULT NULL,
  `ma_dat_ban` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `so_tien` decimal(12,0) NOT NULL,
  `noi_dung` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ngay_giao_dich` datetime DEFAULT NULL,
  `ket_qua` enum('dang_xu_ly','khop','khong_khop_ma','thieu_tien','don_het_han','da_xu_ly') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'dang_xu_ly',
  `du_lieu_goc` json DEFAULT NULL,
  `ngay_tao` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_giao_dich_coc_sepay` (`sepay_id`),
  KEY `idx_giao_dich_coc_dat_ban` (`dat_ban_id`),
  KEY `idx_giao_dich_hoa_don` (`hoa_don_id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `giao_dich_coc`
--

INSERT INTO `giao_dich_coc` (`id`, `sepay_id`, `dat_ban_id`, `hoa_don_id`, `ma_dat_ban`, `so_tien`, `noi_dung`, `ngay_giao_dich`, `ket_qua`, `du_lieu_goc`, `ngay_tao`) VALUES
(1, 102858497, 80, NULL, 'DB5704709493632', 7500, '158859765032-DB5704709493632-CHUYEN TIEN-OQCH000PIMI4-MOMO158859765032MOMO', '2026-11-26 21:53:00', 'khop', '{\"id\": 102858497, \"code\": null, \"content\": \"158859765032-DB5704709493632-CHUYEN TIEN-OQCH000PIMI4-MOMO158859765032MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 158859765032-DB5704709493632-CHUYEN TIEN-OQCH000PIMI4-MOMO158859765032MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26330862233088\", \"transferAmount\": 7500, \"transactionDate\": \"2026-11-26 21:53:00\"}', '2026-11-26 14:52:23'),
(2, 102865647, 81, NULL, 'DB5706464085281', 15000, '158862546966-DB5706464085281-CHUYEN TIEN-OQCH000PITEI-MOMO158862546966MOMO', '2026-11-26 22:22:00', 'khop', '{\"id\": 102865647, \"code\": null, \"content\": \"158862546966-DB5706464085281-CHUYEN TIEN-OQCH000PITEI-MOMO158862546966MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 158862546966-DB5706464085281-CHUYEN TIEN-OQCH000PITEI-MOMO158862546966MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26330808767699\", \"transferAmount\": 15000, \"transactionDate\": \"2026-11-26 22:22:00\"}', '2026-11-26 15:21:49'),
(3, 104099137, 86, NULL, 'DB6131092519341', 2500, '159660370665-DB6131092519341-CHUYEN TIEN-OQCH000Pem1p-MOMO159660370665MOMO', '2026-12-01 20:20:00', 'khop', '{\"id\": 104099137, \"code\": null, \"content\": \"159660370665-DB6131092519341-CHUYEN TIEN-OQCH000Pem1p-MOMO159660370665MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 159660370665-DB6131092519341-CHUYEN TIEN-OQCH000Pem1p-MOMO159660370665MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26335851401204\", \"transferAmount\": 2500, \"transactionDate\": \"2026-12-01 20:20:00\"}', '2026-12-01 13:19:10'),
(4, 104100311, NULL, NULL, NULL, 26000, '159661170193-HD17961313077766224-CHUYEN TIEN-OQCH000Penoh-MOMO159661170193MOMO', '2026-12-01 20:24:00', 'khong_khop_ma', '{\"id\": 104100311, \"code\": null, \"content\": \"159661170193-HD17961313077766224-CHUYEN TIEN-OQCH000Penoh-MOMO159661170193MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 159661170193-HD17961313077766224-CHUYEN TIEN-OQCH000Penoh-MOMO159661170193MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26335404620092\", \"transferAmount\": 26000, \"transactionDate\": \"2026-12-01 20:24:00\"}', '2026-12-01 13:23:41'),
(5, 105048675, 102, NULL, 'DB6449365184304', 5000, '160312320517-DB6449365184304-CHUYEN TIEN-OQCH000Puo22-MOMO160312320517MOMO', '2026-12-05 12:46:00', 'khop', '{\"id\": 105048675, \"code\": null, \"content\": \"160312320517-DB6449365184304-CHUYEN TIEN-OQCH000Puo22-MOMO160312320517MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 160312320517-DB6449365184304-CHUYEN TIEN-OQCH000Puo22-MOMO160312320517MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26339699022300\", \"transferAmount\": 5000, \"transactionDate\": \"2026-12-05 12:46:00\"}', '2026-12-05 05:44:56'),
(6, 106184418, NULL, 198, NULL, 28500, '161069165846-HD17968145588918328-CHUYEN TIEN-OQCH000QLKY4-MOMO161069165846MOMO', '2026-12-09 18:11:00', 'khop', '{\"id\": 106184418, \"code\": null, \"content\": \"161069165846-HD17968145588918328-CHUYEN TIEN-OQCH000QLKY4-MOMO161069165846MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 161069165846-HD17968145588918328-CHUYEN TIEN-OQCH000QLKY4-MOMO161069165846MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26343459214066\", \"transferAmount\": 28500, \"transactionDate\": \"2026-12-09 18:11:00\"}', '2026-12-09 11:10:37'),
(7, 106187055, NULL, 199, NULL, 28500, '161073893916-HD17968151666723122-CHUYEN TIEN-OQCH000QLPVI-MOMO161073893916MOMO', '2026-12-09 18:22:00', 'khop', '{\"id\": 106187055, \"code\": null, \"content\": \"161073893916-HD17968151666723122-CHUYEN TIEN-OQCH000QLPvi-MOMO161073893916MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 161073893916-HD17968151666723122-CHUYEN TIEN-OQCH000QLPvi-MOMO161073893916MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26343820249018\", \"transferAmount\": 28500, \"transactionDate\": \"2026-12-09 18:22:00\"}', '2026-12-09 11:20:59'),
(8, 106260838, NULL, 200, NULL, 28500, 'HD17968326002187806 M2Q26IG9/758393', '2026-12-09 23:24:00', 'khop', '{\"id\": 106260838, \"code\": null, \"content\": \"HD17968326002187806 M2Q26IG9/758393\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify HD17968326002187806 M2Q26IG9/758393\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26344860791207\", \"transferAmount\": 28500, \"transactionDate\": \"2026-12-09 23:24:00\"}', '2026-12-09 16:23:18'),
(9, 109150826, 108, NULL, 'DB7787882505176', 12500, '163076595698-DB7787882505176-CHUYEN TIEN-OQCH000RW9nf-MOMO163076595698MOMO', '2026-12-21 00:33:00', 'khop', '{\"id\": 109150826, \"code\": null, \"content\": \"163076595698-DB7787882505176-CHUYEN TIEN-OQCH000RW9nf-MOMO163076595698MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 163076595698-DB7787882505176-CHUYEN TIEN-OQCH000RW9nf-MOMO163076595698MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26355141602073\", \"transferAmount\": 12500, \"transactionDate\": \"2026-12-21 00:33:00\"}', '2026-12-20 17:31:43'),
(10, 109852143, 109, NULL, 'DB8035858113451', 12500, '163561341811-DB8035858113451-CHUYEN TIEN-OQCH000Rn2PM-MOMO163561341811MOMO', '2026-12-23 21:27:00', 'khop', '{\"id\": 109852143, \"code\": null, \"content\": \"163561341811-DB8035858113451-CHUYEN TIEN-OQCH000Rn2PM-MOMO163561341811MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 163561341811-DB8035858113451-CHUYEN TIEN-OQCH000Rn2PM-MOMO163561341811MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26357946422614\", \"transferAmount\": 12500, \"transactionDate\": \"2026-12-23 21:27:00\"}', '2026-12-23 14:25:23'),
(11, 109868124, 111, NULL, 'DB8041211788633', 4500, '163570268440-DB8041211788633-CHUYEN TIEN-OQCH000RnS8u-MOMO163570268440MOMO', '2026-12-23 22:55:00', 'khop', '{\"id\": 109868124, \"code\": null, \"content\": \"163570268440-DB8041211788633-CHUYEN TIEN-OQCH000RnS8u-MOMO163570268440MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 163570268440-DB8041211788633-CHUYEN TIEN-OQCH000RnS8u-MOMO163570268440MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26358374834820\", \"transferAmount\": 4500, \"transactionDate\": \"2026-12-23 22:55:00\"}', '2026-12-23 15:54:03'),
(12, 109868692, 111, 217, 'DB8041211788633', 98100, '163570634974-HD17980413386580593-CHUYEN TIEN-OQCH000RNSVC-MOMO163570634974MOMO', '2026-12-23 22:58:00', 'khop', '{\"id\": 109868692, \"code\": null, \"content\": \"163570634974-HD17980413386580593-CHUYEN TIEN-OQCH000RnSvc-MOMO163570634974MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 163570634974-HD17980413386580593-CHUYEN TIEN-OQCH000RnSvc-MOMO163570634974MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26358110142514\", \"transferAmount\": 98100, \"transactionDate\": \"2026-12-23 22:58:00\"}', '2026-12-23 15:57:17'),
(13, 109990070, 113, NULL, 'DB8095490643468', 4500, '163658445004-DB8095490643468-CHUYEN TIEN-OQCH000RqKds-MOMO163658445004MOMO', '2026-12-24 14:03:00', 'khop', '{\"id\": 109990070, \"code\": null, \"content\": \"163658445004-DB8095490643468-CHUYEN TIEN-OQCH000RqKds-MOMO163658445004MOMO\", \"gateway\": \"MBBank\", \"subAccount\": null, \"accumulated\": 0, \"description\": \"BankAPINotify 163658445004-DB8095490643468-CHUYEN TIEN-OQCH000RqKds-MOMO163658445004MOMO\", \"transferType\": \"in\", \"accountNumber\": \"0000844954177\", \"referenceCode\": \"FT26358037915505\", \"transferAmount\": 4500, \"transactionDate\": \"2026-12-24 14:03:00\"}', '2026-12-24 07:01:26');

-- --------------------------------------------------------

--
-- Table structure for table `hoa_don`
--

DROP TABLE IF EXISTS `hoa_don`;
CREATE TABLE IF NOT EXISTS `hoa_don` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_hoa_don` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `don_goi_mon_id` int UNSIGNED NOT NULL,
  `khuyen_mai_id` int UNSIGNED DEFAULT NULL,
  `tam_tinh` decimal(14,2) NOT NULL,
  `tien_giam` decimal(14,2) NOT NULL DEFAULT '0.00',
  `tien_phu_thu` decimal(15,2) NOT NULL DEFAULT '0.00',
  `ty_le_thue` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tien_thue` decimal(14,2) NOT NULL DEFAULT '0.00',
  `tong_tien` decimal(14,2) NOT NULL,
  `trang_thai` enum('chua_thanh_toan','da_thanh_toan','da_huy') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'chua_thanh_toan',
  `nguoi_lap_id` int UNSIGNED NOT NULL,
  `ngay_lap` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ty_le_phu_thu` decimal(5,2) NOT NULL DEFAULT '0.00',
  `loai_phu_thu` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'phan_tram',
  `dat_ban_id` int UNSIGNED DEFAULT NULL,
  `khach_hang_id` int UNSIGNED DEFAULT NULL,
  `tien_coc_da_tru` decimal(12,2) NOT NULL DEFAULT '0.00',
  `khuyen_mai_da_tinh` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Đã ghi nhận lượt sử dụng khuyến mãi hay chưa',
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_hoa_don` (`ma_hoa_don`),
  KEY `khuyen_mai_id` (`khuyen_mai_id`),
  KEY `nguoi_lap_id` (`nguoi_lap_id`),
  KEY `idx_hd_ngay` (`ngay_lap`,`trang_thai`),
  KEY `idx_hoa_don_don_trang_thai` (`don_goi_mon_id`,`trang_thai`),
  KEY `idx_hoa_don_dat_ban` (`dat_ban_id`)
) ENGINE=InnoDB AUTO_INCREMENT=220 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Hóa đơn';

--
-- Dumping data for table `hoa_don`
--

INSERT INTO `hoa_don` (`id`, `ma_hoa_don`, `don_goi_mon_id`, `khuyen_mai_id`, `tam_tinh`, `tien_giam`, `tien_phu_thu`, `ty_le_thue`, `tien_thue`, `tong_tien`, `trang_thai`, `nguoi_lap_id`, `ngay_lap`, `ty_le_phu_thu`, `loai_phu_thu`, `dat_ban_id`, `khach_hang_id`, `tien_coc_da_tru`, `khuyen_mai_da_tinh`) VALUES
(181, 'HD17962097330253263', 118, NULL, 140000.00, 0.00, 7000.00, 9.00, 12600.00, 159600.00, 'da_thanh_toan', 1, '2026-12-02 18:08:53', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(182, 'HD17962102304806575', 119, NULL, 195000.00, 0.00, 8500.00, 9.00, 17550.00, 221050.00, 'da_thanh_toan', 1, '2026-12-02 18:17:10', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(183, 'HD17962198146604466', 120, NULL, 190000.00, 0.00, 9500.00, 9.00, 17100.00, 216600.00, 'da_thanh_toan', 1, '2026-12-02 20:56:54', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(184, 'HD17962202385157832', 121, NULL, 85000.00, 0.00, 4250.00, 9.00, 7650.00, 96900.00, 'da_thanh_toan', 1, '2026-12-02 21:03:58', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(185, 'HD17962941294735562', 122, NULL, 55000.00, 0.00, 2750.00, 9.00, 4950.00, 62700.00, 'da_thanh_toan', 1, '2026-12-03 17:35:29', 5.00, 'phan_tram', 97, 2, 0.00, 0),
(186, 'HD17962945812262342', 123, NULL, 210000.00, 0.00, 10500.00, 9.00, 18900.00, 239400.00, 'da_thanh_toan', 1, '2026-12-03 17:43:01', 5.00, 'phan_tram', NULL, 2, 0.00, 0),
(187, 'HD17966499397919542', 124, 3, 485000.00, 72750.00, 12962.50, 9.00, 37102.50, 462315.00, 'da_thanh_toan', 1, '2026-12-07 20:25:39', 5.00, 'phan_tram', NULL, NULL, 0.00, 1),
(188, 'HD17966499737055234', 125, 4, 315000.00, 31500.00, 9450.00, 9.00, 25515.00, 318465.00, 'da_thanh_toan', 1, '2026-12-07 20:26:13', 5.00, 'phan_tram', NULL, NULL, 0.00, 1),
(189, 'HD17966536817584635', 126, 4, 445000.00, 44500.00, 8550.00, 9.00, 36045.00, 445095.00, 'da_thanh_toan', 1, '2026-12-07 21:28:01', 5.00, 'phan_tram', NULL, NULL, 0.00, 1),
(190, 'HD17966539501504469', 127, 4, 95000.00, 9500.00, 4275.00, 9.00, 7695.00, 97470.00, 'da_thanh_toan', 1, '2026-12-07 21:32:30', 5.00, 'phan_tram', NULL, NULL, 0.00, 1),
(191, 'HD17966566846908619', 128, 4, 215000.00, 21500.00, 9675.00, 9.00, 17415.00, 220590.00, 'da_thanh_toan', 1, '2026-12-07 22:18:04', 5.00, 'phan_tram', 103, 2, 0.00, 1),
(192, 'HD17966582740943953', 129, 4, 235000.00, 23500.00, 10575.00, 9.00, 19035.00, 241110.00, 'da_thanh_toan', 1, '2026-12-07 22:44:34', 5.00, 'phan_tram', 104, 2, 0.00, 1),
(193, 'HD17966583100426193', 130, 4, 210000.00, 21000.00, 9450.00, 9.00, 17010.00, 215460.00, 'da_thanh_toan', 1, '2026-12-07 22:45:10', 5.00, 'phan_tram', NULL, NULL, 0.00, 1),
(194, 'HD17966585101473472', 131, 4, 105000.00, 10500.00, 4725.00, 9.00, 8505.00, 107730.00, 'da_thanh_toan', 1, '2026-12-07 22:48:30', 5.00, 'phan_tram', NULL, NULL, 0.00, 1),
(195, 'HD17967241074455773', 132, NULL, 570000.00, 0.00, 10500.00, 9.00, 51300.00, 631800.00, 'da_thanh_toan', 1, '2026-12-08 17:01:47', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(196, 'HD17967525947191968', 133, NULL, 105000.00, 0.00, 5250.00, 9.00, 9450.00, 119700.00, 'da_thanh_toan', 1, '2026-12-09 00:56:34', 5.00, 'phan_tram', NULL, 3, 0.00, 0),
(197, 'HD17968129860319949', 134, NULL, 210000.00, 0.00, 10500.00, 9.00, 18900.00, 239400.00, 'da_thanh_toan', 1, '2026-12-09 17:43:06', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(198, 'HD17968145588918328', 135, NULL, 25000.00, 0.00, 1250.00, 9.00, 2250.00, 28500.00, 'da_thanh_toan', 1, '2026-12-09 18:09:18', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(199, 'HD17968151666723122', 136, NULL, 25000.00, 0.00, 1250.00, 9.00, 2250.00, 28500.00, 'da_thanh_toan', 1, '2026-12-09 18:19:26', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(200, 'HD17968326002187806', 137, NULL, 25000.00, 0.00, 1250.00, 9.00, 2250.00, 28500.00, 'da_thanh_toan', 1, '2026-12-09 23:10:00', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(201, 'HD17968337030674698', 138, NULL, 180000.00, 0.00, 9000.00, 9.00, 16200.00, 205200.00, 'da_thanh_toan', 1, '2026-12-09 23:28:23', 5.00, 'phan_tram', NULL, 4, 0.00, 0),
(202, 'HD17968340843947266', 139, NULL, 105000.00, 0.00, 5250.00, 9.00, 9450.00, 119700.00, 'da_thanh_toan', 1, '2026-12-09 23:34:44', 5.00, 'phan_tram', NULL, 5, 0.00, 0),
(203, 'HD17968368552969723', 140, 5, 315000.00, 200000.00, 5750.00, 9.00, 10350.00, 131100.00, 'da_thanh_toan', 1, '2026-12-10 00:20:55', 5.00, 'phan_tram', NULL, 2, 0.00, 1),
(204, 'HD17968376817536358', 141, NULL, 210000.00, 0.00, 10500.00, 9.00, 18900.00, 239400.00, 'da_thanh_toan', 1, '2026-12-10 00:34:41', 5.00, 'phan_tram', NULL, 5, 0.00, 0),
(205, 'HD17973453648189780', 142, NULL, 325000.00, 0.00, 16250.00, 9.00, 29250.00, 370500.00, 'da_thanh_toan', 1, '2026-12-15 21:36:04', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(206, 'HD17978423714154508', 143, 5, 390000.00, 200000.00, 9500.00, 9.00, 17100.00, 216600.00, 'da_thanh_toan', 1, '2026-12-21 15:39:31', 5.00, 'phan_tram', 108, 2, 12500.00, 1),
(207, 'HD17978439010827445', 144, NULL, 40000.00, 0.00, 2000.00, 9.00, 3600.00, 45600.00, 'da_thanh_toan', 1, '2026-12-21 16:05:01', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(208, 'HD17978581276866021', 145, NULL, 540000.00, 0.00, 27000.00, 9.00, 48600.00, 615600.00, 'da_thanh_toan', 1, '2026-12-21 20:02:07', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(209, 'HD17978598801295885', 146, NULL, 160000.00, 0.00, 8000.00, 9.00, 14400.00, 182400.00, 'da_thanh_toan', 1, '2026-12-21 20:31:20', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(210, 'HD17978634284109002', 147, 5, 440000.00, 200000.00, 12000.00, 9.00, 21600.00, 273600.00, 'da_thanh_toan', 1, '2026-12-21 21:30:28', 5.00, 'phan_tram', NULL, 2, 0.00, 1),
(211, 'HD17978662054287045', 148, 2, 660000.00, 132000.00, 26400.00, 9.00, 47520.00, 601920.00, 'da_thanh_toan', 1, '2026-12-21 22:16:45', 5.00, 'phan_tram', NULL, 6, 0.00, 1),
(213, 'HD17980376529911743', 150, NULL, 25000.00, 0.00, 1250.00, 9.00, 2250.00, 28500.00, 'da_thanh_toan', 1, '2026-12-23 21:54:12', 5.00, 'phan_tram', 109, 2, 12500.00, 0),
(214, 'HD17980404229309621', 151, 3, 370000.00, 55500.00, 15725.00, 9.00, 28305.00, 358530.00, 'da_huy', 1, '2026-12-23 22:40:22', 5.00, 'phan_tram', 110, 2, 0.00, 0),
(215, 'HD17980404802430963', 152, NULL, 45000.00, 0.00, 2250.00, 9.00, 4050.00, 51300.00, 'da_huy', 1, '2026-12-23 22:41:20', 5.00, 'phan_tram', NULL, NULL, 0.00, 0),
(216, 'HD17980405863842037', 153, 3, 415000.00, 62250.00, 17637.50, 9.00, 31747.50, 402135.00, 'da_thanh_toan', 1, '2026-12-23 22:43:06', 5.00, 'phan_tram', 110, 2, 0.00, 1),
(217, 'HD17980413386580593', 154, NULL, 90000.00, 0.00, 4500.00, 9.00, 8100.00, 102600.00, 'da_thanh_toan', 1, '2026-12-23 22:55:38', 5.00, 'phan_tram', 111, 2, 4500.00, 0),
(218, 'HD17980994623652967', 156, NULL, 180000.00, 0.00, 9000.00, 9.00, 16200.00, 205200.00, 'da_thanh_toan', 1, '2026-12-24 15:04:22', 5.00, 'phan_tram', 113, 2, 4500.00, 0),
(219, 'HD17980996282687483', 157, NULL, 90000.00, 0.00, 4500.00, 9.00, 8100.00, 102600.00, 'da_huy', 1, '2026-12-24 15:07:08', 5.00, 'phan_tram', NULL, NULL, 0.00, 0);

-- --------------------------------------------------------

--
-- Table structure for table `hoa_don_chi_tiet`
--

DROP TABLE IF EXISTS `hoa_don_chi_tiet`;
CREATE TABLE IF NOT EXISTS `hoa_don_chi_tiet` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `hoa_don_id` int UNSIGNED NOT NULL,
  `chi_tiet_goi_mon_id` int UNSIGNED DEFAULT NULL,
  `chi_tiet_dat_ban_id` int UNSIGNED DEFAULT NULL,
  `so_luong` smallint UNSIGNED NOT NULL,
  `don_gia` decimal(12,2) NOT NULL,
  `thanh_tien` decimal(14,2) GENERATED ALWAYS AS ((`so_luong` * `don_gia`)) STORED,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_hdct_hoa_don` (`hoa_don_id`),
  KEY `idx_hdct_chi_tiet` (`chi_tiet_goi_mon_id`),
  KEY `idx_hdct_dat_ban` (`chi_tiet_dat_ban_id`)
) ;

--
-- Dumping data for table `hoa_don_chi_tiet`
--

INSERT INTO `hoa_don_chi_tiet` (`id`, `hoa_don_id`, `chi_tiet_goi_mon_id`, `chi_tiet_dat_ban_id`, `so_luong`, `don_gia`, `ngay_tao`) VALUES
(291, 181, 380, NULL, 1, 75000.00, '2026-12-02 18:08:53'),
(292, 181, 381, NULL, 1, 65000.00, '2026-12-02 18:08:53'),
(295, 182, 382, NULL, 1, 95000.00, '2026-12-02 18:18:42'),
(296, 182, 383, NULL, 1, 75000.00, '2026-12-02 18:18:42'),
(297, 182, 384, NULL, 1, 25000.00, '2026-12-02 18:18:42'),
(298, 183, 385, NULL, 2, 95000.00, '2026-12-02 20:56:54'),
(299, 184, 386, NULL, 1, 45000.00, '2026-12-02 21:03:58'),
(300, 184, 387, NULL, 1, 40000.00, '2026-12-02 21:03:58'),
(301, 185, 388, NULL, 1, 55000.00, '2026-12-03 17:35:29'),
(302, 185, 389, NULL, 1, 0.00, '2026-12-03 17:35:29'),
(303, 186, 390, NULL, 1, 105000.00, '2026-12-03 17:43:01'),
(304, 186, 391, NULL, 1, 105000.00, '2026-12-03 17:43:01'),
(308, 187, 392, NULL, 1, 105000.00, '2026-12-07 20:25:52'),
(309, 187, 393, NULL, 1, 105000.00, '2026-12-07 20:25:52'),
(310, 187, 394, NULL, 1, 95000.00, '2026-12-07 20:25:52'),
(311, 187, 395, NULL, 1, 180000.00, '2026-12-07 20:25:52'),
(323, 189, 398, NULL, 1, 95000.00, '2026-12-07 21:31:25'),
(324, 189, 399, NULL, 1, 95000.00, '2026-12-07 21:31:25'),
(325, 189, 400, NULL, 1, 180000.00, '2026-12-07 21:31:25'),
(326, 189, 401, NULL, 1, 25000.00, '2026-12-07 21:31:25'),
(327, 189, 402, NULL, 1, 25000.00, '2026-12-07 21:31:25'),
(328, 189, 403, NULL, 1, 25000.00, '2026-12-07 21:31:25'),
(329, 190, 404, NULL, 1, 95000.00, '2026-12-07 21:32:30'),
(330, 191, 405, NULL, 1, 120000.00, '2026-12-07 22:18:04'),
(331, 191, 406, NULL, 1, 95000.00, '2026-12-07 22:18:04'),
(332, 188, 396, NULL, 1, 105000.00, '2026-12-07 22:42:44'),
(333, 188, 397, NULL, 1, 105000.00, '2026-12-07 22:42:44'),
(334, 188, 410, NULL, 1, 105000.00, '2026-12-07 22:42:44'),
(335, 192, 407, NULL, 1, 95000.00, '2026-12-07 22:44:34'),
(336, 192, 408, NULL, 1, 75000.00, '2026-12-07 22:44:34'),
(337, 192, 409, NULL, 1, 65000.00, '2026-12-07 22:44:34'),
(338, 193, 411, NULL, 1, 105000.00, '2026-12-07 22:45:10'),
(339, 193, 412, NULL, 1, 105000.00, '2026-12-07 22:45:10'),
(340, 194, 413, NULL, 1, 105000.00, '2026-12-07 22:48:30'),
(346, 195, 414, NULL, 1, 105000.00, '2026-12-08 17:12:00'),
(347, 195, 415, NULL, 1, 105000.00, '2026-12-08 17:12:00'),
(348, 195, 416, NULL, 1, 180000.00, '2026-12-08 17:12:00'),
(349, 195, 417, NULL, 1, 180000.00, '2026-12-08 17:12:00'),
(350, 196, 418, NULL, 1, 105000.00, '2026-12-09 00:56:34'),
(351, 197, 419, NULL, 1, 105000.00, '2026-12-09 17:43:06'),
(352, 197, 420, NULL, 1, 105000.00, '2026-12-09 17:43:06'),
(353, 198, 421, NULL, 1, 25000.00, '2026-12-09 18:09:18'),
(354, 199, 422, NULL, 1, 25000.00, '2026-12-09 18:19:26'),
(355, 200, 423, NULL, 1, 25000.00, '2026-12-09 23:10:00'),
(356, 201, 424, NULL, 1, 180000.00, '2026-12-09 23:28:23'),
(357, 202, 425, NULL, 1, 105000.00, '2026-12-09 23:34:44'),
(365, 203, 426, NULL, 1, 105000.00, '2026-12-10 00:34:28'),
(366, 203, 427, NULL, 1, 105000.00, '2026-12-10 00:34:28'),
(367, 203, 428, NULL, 1, 105000.00, '2026-12-10 00:34:28'),
(370, 204, 429, NULL, 1, 105000.00, '2026-12-10 00:35:16'),
(371, 204, 430, NULL, 1, 105000.00, '2026-12-10 00:35:16'),
(372, 205, 431, NULL, 1, 105000.00, '2026-12-15 21:36:04'),
(373, 205, 432, NULL, 1, 180000.00, '2026-12-15 21:36:04'),
(374, 205, 433, NULL, 1, 40000.00, '2026-12-15 21:36:04'),
(394, 206, 434, NULL, 1, 25000.00, '2026-12-21 15:46:42'),
(395, 206, 435, NULL, 1, 40000.00, '2026-12-21 15:46:42'),
(396, 206, 436, NULL, 1, 110000.00, '2026-12-21 15:46:42'),
(397, 206, 437, NULL, 1, 110000.00, '2026-12-21 15:46:42'),
(398, 206, 438, NULL, 1, 105000.00, '2026-12-21 15:46:42'),
(399, 207, 439, NULL, 1, 40000.00, '2026-12-21 16:05:01'),
(411, 208, 440, NULL, 1, 40000.00, '2026-12-21 20:30:26'),
(412, 208, 441, NULL, 1, 105000.00, '2026-12-21 20:30:26'),
(413, 208, 442, NULL, 1, 65000.00, '2026-12-21 20:30:26'),
(414, 208, 443, NULL, 1, 65000.00, '2026-12-21 20:30:26'),
(415, 208, 444, NULL, 1, 25000.00, '2026-12-21 20:30:26'),
(416, 208, 445, NULL, 1, 110000.00, '2026-12-21 20:30:26'),
(417, 208, 446, NULL, 1, 65000.00, '2026-12-21 20:30:26'),
(418, 208, 447, NULL, 1, 65000.00, '2026-12-21 20:30:26'),
(425, 209, 448, NULL, 1, 40000.00, '2026-12-21 20:58:25'),
(426, 209, 449, NULL, 1, 40000.00, '2026-12-21 20:58:25'),
(427, 209, 450, NULL, 1, 40000.00, '2026-12-21 20:58:25'),
(428, 209, 451, NULL, 1, 40000.00, '2026-12-21 20:58:25'),
(499, 211, 456, NULL, 1, 110000.00, '2026-12-21 22:30:26'),
(500, 211, 457, NULL, 1, 110000.00, '2026-12-21 22:30:26'),
(501, 211, 458, NULL, 1, 110000.00, '2026-12-21 22:30:26'),
(502, 211, 459, NULL, 1, 110000.00, '2026-12-21 22:30:26'),
(503, 211, 460, NULL, 1, 110000.00, '2026-12-21 22:30:26'),
(504, 211, 461, NULL, 1, 110000.00, '2026-12-21 22:30:26'),
(505, 210, 452, NULL, 1, 110000.00, '2026-12-22 21:27:24'),
(506, 210, 453, NULL, 1, 110000.00, '2026-12-22 21:27:24'),
(507, 210, 454, NULL, 1, 110000.00, '2026-12-22 21:27:24'),
(508, 210, 455, NULL, 1, 110000.00, '2026-12-22 21:27:24'),
(517, 213, NULL, 184, 1, 25000.00, '2026-12-23 22:08:52'),
(552, 215, 473, NULL, 1, 45000.00, '2026-12-23 22:41:20'),
(553, 214, 468, NULL, 1, 300000.00, '2026-12-23 22:41:44'),
(554, 214, 469, NULL, 1, 0.00, '2026-12-23 22:41:44'),
(555, 214, 470, NULL, 1, 0.00, '2026-12-23 22:41:44'),
(556, 214, 471, NULL, 1, 0.00, '2026-12-23 22:41:44'),
(557, 214, 472, NULL, 1, 25000.00, '2026-12-23 22:41:44'),
(558, 214, 473, NULL, 1, 45000.00, '2026-12-23 22:41:44'),
(567, 216, 468, NULL, 1, 300000.00, '2026-12-23 22:51:58'),
(568, 216, 469, NULL, 1, 0.00, '2026-12-23 22:51:58'),
(569, 216, 470, NULL, 1, 0.00, '2026-12-23 22:51:58'),
(570, 216, 471, NULL, 1, 0.00, '2026-12-23 22:51:58'),
(571, 216, 472, NULL, 1, 25000.00, '2026-12-23 22:51:58'),
(572, 216, 473, NULL, 1, 45000.00, '2026-12-23 22:51:58'),
(573, 216, 474, NULL, 1, 45000.00, '2026-12-23 22:51:58'),
(579, 217, 475, NULL, 1, 45000.00, '2026-12-23 22:56:51'),
(580, 217, 476, NULL, 1, 45000.00, '2026-12-23 22:56:51'),
(583, 219, 479, NULL, 1, 45000.00, '2026-12-24 15:07:08'),
(584, 219, 480, NULL, 1, 45000.00, '2026-12-24 15:07:08'),
(589, 218, 477, NULL, 1, 45000.00, '2026-12-24 15:58:42'),
(590, 218, 478, NULL, 1, 45000.00, '2026-12-24 15:58:42'),
(591, 218, 479, NULL, 1, 45000.00, '2026-12-24 15:58:42'),
(592, 218, 480, NULL, 1, 45000.00, '2026-12-24 15:58:42');

-- --------------------------------------------------------

--
-- Table structure for table `khach_hang`
--

DROP TABLE IF EXISTS `khach_hang`;
CREATE TABLE IF NOT EXISTS `khach_hang` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ho_ten` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `so_dien_thoai` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `mat_khau` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reset_otp_hash` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reset_otp_expires_at` datetime DEFAULT NULL,
  `reset_otp_attempts` int NOT NULL DEFAULT '0',
  `reset_token_hash` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reset_token_expires_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `so_dien_thoai` (`so_dien_thoai`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Khách hàng';

--
-- Dumping data for table `khach_hang`
--

INSERT INTO `khach_hang` (`id`, `ho_ten`, `so_dien_thoai`, `email`, `ngay_tao`, `mat_khau`, `reset_otp_hash`, `reset_otp_expires_at`, `reset_otp_attempts`, `reset_token_hash`, `reset_token_expires_at`) VALUES
(2, 'tuan', '0359898732', 'voanhtuan280804@gmail.com', '2026-10-28 23:54:54', '$2b$12$qIYvRsSa0445pgkpiKFwI.RZtGKn8m/xZ9Xx0AaFxaH1IJIULfWOK', NULL, NULL, 0, NULL, NULL),
(4, 'tuan', '0757638014', NULL, '2026-12-09 23:28:56', NULL, NULL, NULL, 0, NULL, NULL),
(5, 'tuan', '0767638014', NULL, '2026-12-09 23:36:08', NULL, NULL, NULL, 0, NULL, NULL),
(6, 'tuan2', '0359898731', NULL, '2026-12-21 22:29:38', NULL, NULL, NULL, 0, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `khuyen_mai`
--

DROP TABLE IF EXISTS `khuyen_mai`;
CREATE TABLE IF NOT EXISTS `khuyen_mai` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `ten` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mo_ta` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `loai_giam` enum('phan_tram','co_dinh') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `gia_tri_giam` decimal(12,2) NOT NULL,
  `giam_toi_da` decimal(12,2) DEFAULT NULL,
  `don_toi_thieu` decimal(12,2) NOT NULL DEFAULT '0.00',
  `bat_dau` datetime NOT NULL,
  `ket_thuc` datetime NOT NULL,
  `gioi_han_su_dung` int UNSIGNED DEFAULT NULL,
  `da_su_dung` int UNSIGNED NOT NULL DEFAULT '0',
  `trang_thai` enum('nhap','dang_ap_dung','tam_dung','het_han') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'nhap',
  `nguoi_tao_id` int UNSIGNED DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `loai_dieu_kien` enum('don_hang','chi_tieu_tich_luy') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'don_hang',
  `chi_tieu_tich_luy_toi_thieu` decimal(15,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma` (`ma`),
  KEY `nguoi_tao_id` (`nguoi_tao_id`),
  KEY `idx_km_thoi_gian` (`trang_thai`,`bat_dau`,`ket_thuc`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `khuyen_mai`
--

INSERT INTO `khuyen_mai` (`id`, `ma`, `ten`, `mo_ta`, `loai_giam`, `gia_tri_giam`, `giam_toi_da`, `don_toi_thieu`, `bat_dau`, `ket_thuc`, `gioi_han_su_dung`, `da_su_dung`, `trang_thai`, `nguoi_tao_id`, `ngay_tao`, `loai_dieu_kien`, `chi_tieu_tich_luy_toi_thieu`) VALUES
(2, 'KM002', 'Giảm 20%', 'Giảm trực tiếp 20.000 đồng cho hóa đơn từ 150.000 đồng', 'phan_tram', 20.00, NULL, 500000.00, '2026-01-01 00:00:00', '2027-12-31 23:59:00', 200, 21, 'dang_ap_dung', NULL, '2026-10-27 00:27:15', 'don_hang', NULL),
(3, 'KM003', 'Ưu đãi gia đình', 'Giảm 15%', 'phan_tram', 15.00, 100000.00, 300000.00, '2026-01-01 00:00:00', '2027-12-31 23:59:00', 50, 15, 'dang_ap_dung', NULL, '2026-10-27 00:27:15', 'don_hang', NULL),
(5, 'KM00004', 'Dành cho khách hàng VIP', NULL, 'co_dinh', 200000.00, NULL, 0.00, '2026-12-09 16:56:00', '2027-01-24 16:56:00', NULL, 3, 'dang_ap_dung', NULL, '2026-12-09 16:56:20', 'chi_tieu_tich_luy', 10000000.00);

-- --------------------------------------------------------

--
-- Table structure for table `khu_vuc`
--

DROP TABLE IF EXISTS `khu_vuc`;
CREATE TABLE IF NOT EXISTS `khu_vuc` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ten` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mo_ta` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `trang_thai` enum('hoat_dong','ngung_hoat_dong') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'hoat_dong',
  PRIMARY KEY (`id`),
  UNIQUE KEY `ten` (`ten`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Khu vực';

--
-- Dumping data for table `khu_vuc`
--

INSERT INTO `khu_vuc` (`id`, `ten`, `mo_ta`, `trang_thai`) VALUES
(1, 'Tầng 2', 'Khu vực tầng trệt', 'hoat_dong'),
(2, 'Sân vườn', 'Khu ngoài trời', 'hoat_dong'),
(3, 'Phòng VIP', 'Phòng riêng', 'hoat_dong');

-- --------------------------------------------------------

--
-- Table structure for table `mon_an`
--

DROP TABLE IF EXISTS `mon_an`;
CREATE TABLE IF NOT EXISTS `mon_an` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `danh_muc_id` int UNSIGNED NOT NULL,
  `ten` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mo_ta` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `gia` decimal(12,2) NOT NULL,
  `don_vi_tinh` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'phan',
  `hinh_anh` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `trang_thai` enum('dang_ban','het_mon','ngung_kinh_doanh') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'dang_ban',
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mon_danh_muc` (`danh_muc_id`,`trang_thai`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `mon_an`
--

INSERT INTO `mon_an` (`id`, `danh_muc_id`, `ten`, `mo_ta`, `gia`, `don_vi_tinh`, `hinh_anh`, `trang_thai`, `ngay_tao`, `ngay_cap_nhat`) VALUES
(1, 1, 'Cơm niêu truyền thống', 'Cơm niêu nóng, thơm, dùng kèm món mặn.', 85000.00, 'Phần', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR-vYvVJAzMLlQ-GjJBUy931Munrq5lSg4oED8I0EoCXg&s=10', 'dang_ban', '2026-10-19 22:21:31', '2026-12-23 21:48:13'),
(2, 1, 'Cơm niêu cháy cạnh', 'Cơm niêu có lớp cháy vàng giòn.', 65000.00, 'Phần', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRx0qs9-gcCZ-0N038XxUolfPrLltfHWZbzV7sXGefevohlY_S_qo3Uvu6M&s=10', 'dang_ban', '2026-10-19 22:21:31', '2026-10-19 22:47:31'),
(3, 1, 'Cơm niêu gia đình', 'Phần cơm dành cho gia đình từ 2 đến 3 người.', 180000.00, 'Phần', 'https://static.vinwonders.com/production/com-nieu-hue-2.jpeg', 'dang_ban', '2026-10-19 22:21:31', '2026-12-23 21:48:13'),
(4, 2, 'Cá kho tộ', 'Cá kho cùng gia vị truyền thống.', 95000.00, 'Phần', 'https://cdnv2.tgdd.vn/mwg-static/common/Common/05052025%20-%202025-05-09T154044.858.jpg', 'dang_ban', '2026-10-19 22:21:31', '2026-12-24 14:20:05'),
(5, 2, 'Thịt rang cháy cạnh', 'Thịt rang đậm đà, ăn cùng cơm nóng.', 85000.00, 'Phần', 'https://www.cet.edu.vn/wp-content/uploads/2019/08/cach-lam-thit-kho-chay-canh.jpg', 'dang_ban', '2026-10-19 22:21:31', '2026-12-24 14:20:05'),
(6, 2, 'Gà chiên nước mắm', 'Gà chiên vàng, phủ sốt nước mắm.', 105000.00, 'Phần', 'https://cdnv2.tgdd.vn/mwg-static/common/Common/Hinh%20thumb%20t03%201200676%20-%202026-03-25T115009.798.jpg', 'dang_ban', '2026-10-19 22:21:31', '2026-12-24 14:20:05'),
(8, 3, 'Thịt kho trứng', 'Thịt kho trứng theo phong cách cơm nhà.', 90000.00, 'Phần', 'https://cooponline.vn/tin-tuc/wp-content/uploads/2025/09/Avatar.png', 'ngung_kinh_doanh', '2026-10-19 22:21:31', '2026-12-24 14:30:31'),
(9, 3, 'Tôm rim mặn ngọt', 'Tôm rim với nước sốt mặn ngọt.', 110000.00, 'Phần', 'https://cdnv2.tgdd.vn/mwg-static/common/Common/cach-lam-tom-rim-thit-ba-chi..jpg', 'ngung_kinh_doanh', '2026-10-19 22:21:31', '2026-12-24 14:30:31'),
(10, 4, 'Bò xào hành tây', 'Thịt bò xào hành tây thơm ngon.', 95000.00, 'Phần', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQIhQQS0yukRbYq8qhsegnBRYSCJfdJ9Wh8FKZvnaZLDA&s=10', 'dang_ban', '2026-10-19 22:21:31', '2026-12-23 21:48:13'),
(11, 4, 'Rau củ xào thập cẩm', 'Rau củ theo mùa xào vừa chín tới.', 55000.00, 'Phần', 'https://monngonmoingay.com/wp-content/uploads/2015/08/AGF-1745-rau-xao-thap-cam.png', 'het_mon', '2026-10-19 22:21:31', '2026-10-19 23:03:02'),
(12, 5, 'Canh chua cá', 'Canh chua cá với rau thơm và cà chua.', 75000.00, 'Tô', 'https://www.huongnghiepaau.com/wp-content/uploads/2018/03/cach-nau-canh-chua-ca-dieu-hong.jpg', 'dang_ban', '2026-10-19 22:21:31', '2026-12-23 21:48:13'),
(13, 5, 'Canh rau ngót thịt bằm', 'Canh rau ngót nấu thịt bằm.', 45000.00, 'Tô', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQKzZR_rTcWTZOgHWPhiiCShBUc_pW8L2o8Vz2ZU6Hm3u7i5hLhtCFiQ8AF&s=10', 'dang_ban', '2026-10-19 22:21:31', '2026-12-23 21:48:57'),
(14, 6, 'Rau muống xào tỏi', 'Rau muống xào tỏi thơm.', 45000.00, 'Phần', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTQYg9gCPyX0iwUwtv2w-IRrGyju4vuBiejrZ1XLpKwyTf0Jry1EFBRPrId&s=10', 'dang_ban', '2026-10-19 22:21:31', '2026-12-23 21:49:56'),
(15, 6, 'Đậu hũ chiên', 'Đậu hũ chiên vàng, dùng kèm nước chấm.', 40000.00, 'Phần', 'https://cdn.hstatic.net/files/200000700229/article/dau-hu-chien-sa-ot-1_befda4ae9c4445cbb3401758327e1d4a.jpg', 'dang_ban', '2026-10-19 22:21:31', '2026-10-19 22:51:00'),
(16, 7, 'Rau câu dừa', 'Rau câu vị dừa thanh mát.', 25000.00, 'Phần', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQQ3zfb92uobsxVWuI91OboWVjtTQLAW7b3xFOpM1dQMqmuPl5lHtGkRBWG&s=10', 'dang_ban', '2026-10-19 22:21:31', '2026-10-19 22:52:58'),
(17, 7, 'Trái cây theo mùa', 'Đĩa trái cây tươi theo mùa.', 45000.00, 'Phần', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRqELq-f8nkXc2JBL75iPgmTrVN5Sg5Jwr6ply0zvtDmtal0_i2BvE17ho&s=10', 'het_mon', '2026-10-19 22:21:31', '2026-12-24 14:31:15'),
(19, 8, 'Nước suối', 'Nước suối đóng chai.', 12000.00, 'Chai', 'https://anbinhphat.com/wp-content/uploads/2023/08/nuoc-number-1-3.jpg', 'het_mon', '2026-10-19 22:21:31', '2026-10-19 22:54:47'),
(20, 8, 'Trà đào', 'Trà đào thanh mát.', 35000.00, 'Ly', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQVE1eX6K815lcCWCM8-0nOWJSRtDcfQ9HgD_cjw4zl0jQTmfHDTeW0B8ep&s=10', 'het_mon', '2026-10-19 22:21:31', '2026-12-18 22:52:34'),
(21, 8, 'Nước cam', 'Nước cam tươi.', 40000.00, 'Ly', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQetL9FQTI_HxQpCh6d6r6I1D_EX7mG7PmYJVPbA3x98KeoNF1R64IyKPo&s=10', 'het_mon', '2026-10-19 22:21:31', '2026-12-18 22:52:34'),
(22, 2, 'Bò lúc lắc', 'Thịt bò áp chảo cùng rau củ.', 120000.00, 'Phần', 'https://daynauan.info.vn/wp-content/uploads/2020/11/bo-luc-lac.jpg', 'dang_ban', '2026-10-19 22:21:56', '2026-12-24 14:20:05'),
(23, 8, 'Sữa bắp', 'Sữa bắp thơm béo.', 25000.00, 'Ly', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfaxjQQIzWw6Spql0N2NiFX-UvZpxy5KfK49bNVRzbvX4gsRwJJhCfs8c&s=10', 'dang_ban', '2026-10-19 22:21:56', '2026-12-23 21:47:58');

-- --------------------------------------------------------

--
-- Table structure for table `nguyen_lieu`
--

DROP TABLE IF EXISTS `nguyen_lieu`;
CREATE TABLE IF NOT EXISTS `nguyen_lieu` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ten` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `don_vi` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `so_luong_ton` decimal(12,3) NOT NULL DEFAULT '0.000',
  `ton_toi_thieu` decimal(12,3) NOT NULL DEFAULT '0.000',
  `gia_nhap` decimal(12,2) NOT NULL DEFAULT '0.00',
  `trang_thai` enum('hoat_dong','ngung_hoat_dong') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'hoat_dong',
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ten` (`ten`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `nguyen_lieu`
--

INSERT INTO `nguyen_lieu` (`id`, `ten`, `don_vi`, `so_luong_ton`, `ton_toi_thieu`, `gia_nhap`, `trang_thai`, `ngay_cap_nhat`) VALUES
(1, 'Gạo ST25', 'kg', 44.100, 10.000, 30000.00, 'hoat_dong', '2026-12-23 21:54:20'),
(2, 'Thịt heo', 'kg', 19.750, 5.000, 120000.00, 'hoat_dong', '2026-12-24 15:02:18'),
(3, 'Thịt bò', 'kg', 18.900, 5.000, 250000.00, 'hoat_dong', '2026-12-07 22:16:43'),
(4, 'Cá lóc', 'kg', 7.300, 3.000, 10000.00, 'hoat_dong', '2026-12-07 22:16:45'),
(5, 'Rau muống', 'kg', 9.400, 3.000, 20000.00, 'hoat_dong', '2026-12-24 15:07:27'),
(6, 'Cà chua', 'kg', 0.000, 2.000, 0.00, 'ngung_hoat_dong', '2026-11-30 01:21:20'),
(7, 'Hành lá', 'kg', 9.965, 1.000, 10000.00, 'hoat_dong', '2026-12-24 15:02:18'),
(8, 'Dầu ăn', 'lít', 3.350, 2.000, 10000.00, 'hoat_dong', '2026-12-24 15:07:27'),
(9, 'Nước mắm', 'lít', 58.880, 2.000, 70000.00, 'hoat_dong', '2026-12-23 21:52:28'),
(10, 'Đường', 'kg', 8.610, 2.000, 3000.00, 'hoat_dong', '2026-12-23 22:40:32'),
(11, 'Thịt', 'kg', 20.000, 10.000, 120000.00, 'hoat_dong', '2026-12-07 22:07:15'),
(12, 'Bắp', 'kg', 9.500, 5.000, 15000.00, 'hoat_dong', '2026-12-23 22:40:32');

-- --------------------------------------------------------

--
-- Table structure for table `nhan_vien`
--

DROP TABLE IF EXISTS `nhan_vien`;
CREATE TABLE IF NOT EXISTS `nhan_vien` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `vai_tro_id` int UNSIGNED NOT NULL,
  `ho_ten` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `ten_dang_nhap` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mat_khau_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `so_dien_thoai` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dia_chi` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `gioi_tinh` enum('nam','nu','khac') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT 'khac',
  `ngay_sinh` date DEFAULT NULL,
  `ngay_vao_lam` date DEFAULT NULL,
  `trang_thai` enum('hoat_dong','ngung_hoat_dong','bi_khoa') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'hoat_dong',
  `lan_dang_nhap_cuoi` datetime DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `anh_dai_dien` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `so_lan_dang_nhap_sai` int NOT NULL DEFAULT '0',
  `thoi_gian_khoa` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ten_dang_nhap` (`ten_dang_nhap`),
  UNIQUE KEY `email` (`email`),
  KEY `vai_tro_id` (`vai_tro_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Nhân viên + tài khoản đăng nhập';

--
-- Dumping data for table `nhan_vien`
--

INSERT INTO `nhan_vien` (`id`, `vai_tro_id`, `ho_ten`, `ten_dang_nhap`, `mat_khau_hash`, `so_dien_thoai`, `email`, `dia_chi`, `gioi_tinh`, `ngay_sinh`, `ngay_vao_lam`, `trang_thai`, `lan_dang_nhap_cuoi`, `ngay_tao`, `ngay_cap_nhat`, `anh_dai_dien`, `so_lan_dang_nhap_sai`, `thoi_gian_khoa`) VALUES
(1, 2, 'Võ Anh Tuấn', 'anhtuan', '$2b$12$NJhyCdoTTs72y.oqtg44.ebEyxpEk8UHLA/qE6mgm4oorLVN5Jidy', '0359898732', 'admin@comviet.vn', 'Hưng Long', 'nam', '2004-08-25', '2026-10-20', 'hoat_dong', '2026-12-24 14:02:43', '2026-10-20 01:06:18', '2026-12-24 14:02:43', '/uploads/nhan-vien/avatar-1792510272522-647373543.webp', 0, NULL),
(3, 3, 'Tuấn', 'bep', '$2b$10$eO6leBOnBBljKQKnzWzztO6DGO1ds4eqURmAGS8ydXpkfoZwXFgDO', '+8435989824', 'ittuan155@gmail.com', 'qrq', 'nam', NULL, NULL, 'hoat_dong', '2026-12-24 15:02:11', '2026-10-26 23:31:52', '2026-12-24 15:02:11', '/uploads/nhan-vien/avatar-1793502428705-861213380.jpg', 0, NULL),
(4, 2, 'Tuấn', 'voanhtuan280804', '$2b$12$QKnr7KaewUju7hh3IPTUJeRJcLQzwg0K2mW/6izUuESsKFcyf.MHG', NULL, NULL, NULL, 'khac', NULL, NULL, 'hoat_dong', '2026-11-12 22:33:28', '2026-11-12 22:32:03', '2026-11-12 22:33:40', NULL, 0, NULL),
(5, 1, 'Tuấn', 'admin', '$2b$12$9cR3/d6kII0ZhBl5RDrl7Oe2IQhPEW1ELICp2DoE2OTwiMBbm06Be', NULL, 'voanhtuan280804@gmail.com', NULL, 'khac', NULL, NULL, 'hoat_dong', '2026-12-24 14:03:32', '2026-11-15 19:37:55', '2026-12-24 14:03:32', NULL, 0, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `nhat_ky_he_thong`
--

DROP TABLE IF EXISTS `nhat_ky_he_thong`;
CREATE TABLE IF NOT EXISTS `nhat_ky_he_thong` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `nhan_vien_id` int UNSIGNED DEFAULT NULL,
  `hanh_dong` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `doi_tuong` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `doi_tuong_id` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `chi_tiet` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `dia_chi_ip` varchar(45) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ngay_tao` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_nhat_ky_nv` (`nhan_vien_id`,`ngay_tao`)
) ENGINE=InnoDB AUTO_INCREMENT=113 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Nhật ký hoạt động / bảo mật';

--
-- Dumping data for table `nhat_ky_he_thong`
--

INSERT INTO `nhat_ky_he_thong` (`id`, `nhan_vien_id`, `hanh_dong`, `doi_tuong`, `doi_tuong_id`, `chi_tiet`, `dia_chi_ip`, `ngay_tao`) VALUES
(1, 5, 'CAP_NHAT', 'LOGO_NHA_HANG', NULL, 'Cập nhật logo nhà hàng', '::1', '2026-11-15 23:18:10'),
(2, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-15 23:30:18'),
(3, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-15 23:31:48'),
(4, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-15 23:39:57'),
(5, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-15 23:51:35'),
(6, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::ffff:127.0.0.1', '2026-11-15 23:52:01'),
(7, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-15 23:52:21'),
(8, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-15 23:55:34'),
(9, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-15 23:59:25'),
(10, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-16 00:01:47'),
(11, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm dat_ban', '::1', '2026-11-16 00:07:22'),
(12, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm dat_ban', '::1', '2026-11-16 00:07:26'),
(13, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm dat_ban', '::1', '2026-11-16 00:07:30'),
(14, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm dat_ban', '::1', '2026-11-16 00:07:36'),
(15, 5, 'CAP_NHAT', 'THONG_BAO', '1', 'Cập nhật trạng thái thông báo: 0', '::1', '2026-11-16 00:16:44'),
(16, 5, 'CAP_NHAT', 'THONG_BAO', '1', 'Cập nhật trạng thái thông báo: 1', '::1', '2026-11-16 00:16:49'),
(17, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-16 00:32:45'),
(18, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-16 00:33:32'),
(19, 5, 'CAP_NHAT', 'CAU_HINH_THUE', '1', 'Cập nhật VAT: 9%', '::1', '2026-11-16 21:31:02'),
(20, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm thanh_toan', '::1', '2026-11-16 22:20:15'),
(21, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm dat_ban', '::1', '2026-11-16 22:41:33'),
(22, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm dat_ban', '::1', '2026-11-16 22:41:42'),
(23, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-16 23:08:59'),
(24, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-16 23:10:04'),
(25, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nha_hang', '::1', '2026-11-16 23:10:34'),
(26, 5, 'CAP_NHAT', 'THONG_BAO', '1', 'Cập nhật trạng thái thông báo: 0', '::1', '2026-11-16 23:14:41'),
(27, 5, 'CAP_NHAT', 'CAU_HINH_THUE', '1', 'Cập nhật VAT: 9%', '::1', '2026-11-16 23:19:38'),
(28, 5, 'CAP_NHAT', 'THONG_BAO', '1', 'Cập nhật trạng thái thông báo: 1', '::1', '2026-11-16 23:33:56'),
(29, 5, 'CAP_NHAT', 'CAU_HINH_THUE', '1', 'Cập nhật VAT: 9%', '::1', '2026-11-16 23:51:00'),
(30, 5, 'CAP_NHAT', 'THONG_BAO', '1', 'Cập nhật trạng thái thông báo: 0', '::1', '2026-11-16 23:58:00'),
(31, 5, 'CAP_NHAT', 'THONG_BAO', '3', 'Cập nhật trạng thái thông báo: 0', '::1', '2026-11-16 23:59:22'),
(32, 5, 'CAP_NHAT', 'THONG_BAO', '3', 'Cập nhật trạng thái thông báo: 1', '::1', '2026-11-17 00:00:07'),
(33, 5, 'CAP_NHAT', 'THONG_BAO', '2', 'Cập nhật trạng thái thông báo: 0', '::1', '2026-11-17 00:00:49'),
(34, 5, 'CAP_NHAT', 'THONG_BAO', '2', 'Cập nhật trạng thái thông báo: 1', '::1', '2026-11-17 00:01:19'),
(35, 5, 'CAP_NHAT', 'THONG_BAO', '1', 'Cập nhật trạng thái thông báo: 1', '::1', '2026-11-17 00:04:19'),
(36, 5, 'SAO_LUU', 'CO_SO_DU_LIEU', NULL, 'Sao lưu database thành công: nhahang-1794849958938.sql', '::1', '2026-11-17 00:25:59'),
(37, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm thanh_toan', '::1', '2026-11-17 18:53:44'),
(38, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm thanh toán', '::1', '2026-11-17 19:07:14'),
(39, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm thanh toán', '::1', '2026-11-17 19:07:28'),
(40, 5, 'SAO_LUU', 'CO_SO_DU_LIEU', NULL, 'Sao lưu database thành công: nhahang-1794927126149.sql', '::1', '2026-11-17 21:52:06'),
(41, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-11-17 22:47:50'),
(42, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-11-17 22:49:48'),
(43, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-11-17 22:52:10'),
(44, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-11-17 22:52:32'),
(45, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-11-18 08:01:58'),
(46, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-11-18 08:02:50'),
(47, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm thanh toán', '::1', '2026-11-26 16:56:46'),
(48, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-28 17:19:09'),
(49, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 16:42:33'),
(50, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 17:07:13'),
(51, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 17:08:28'),
(52, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 17:08:47'),
(53, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 19:17:25'),
(54, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 19:19:16'),
(55, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 19:22:02'),
(56, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 19:36:32'),
(57, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 19:36:44'),
(58, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-11-30 19:38:20'),
(59, 5, 'CAP_NHAT', 'LOGO_NHA_HANG', NULL, 'Cập nhật logo nhà hàng', '::1', '2026-11-30 19:48:33'),
(60, 5, 'DOI_MAT_KHAU', 'NHAN_VIEN', '5', 'Thay đổi mật khẩu tài khoản', '::1', '2026-11-30 21:42:41'),
(61, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-12-02 15:45:24'),
(62, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-12-03 21:37:48'),
(63, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-12-07 20:23:57'),
(64, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-12-09 00:05:01'),
(65, NULL, 'THEM_MOI', 'BAN_AN', '28', 'Thêm bàn VIPPPPP', '::1', '2026-12-09 00:09:27'),
(66, NULL, 'XOA', 'BAN_AN', '28', 'Xóa bàn có ID 28', '::1', '2026-12-09 00:10:11'),
(67, NULL, 'THEM_MOI', 'COMBO', '3', 'Thêm combo COMB00002 - Dành cho 4 người', '::1', '2026-12-09 00:29:56'),
(68, NULL, 'THEM_MOI', 'KHUYEN_MAI', '5', 'Thêm khuyến mãi KM00004 - Dành cho khách hàng VIP', '::1', '2026-12-09 16:56:20'),
(69, NULL, 'CAP_NHAT', 'KHUYEN_MAI', '5', 'Cập nhật khuyến mãi KM00004 - Dành cho khách hàng VIP thành KM00004 - Dành cho khách hàng VIP', '::1', '2026-12-09 17:02:34'),
(70, NULL, 'CAP_NHAT', 'KHUYEN_MAI', '5', 'Cập nhật khuyến mãi KM00004 - Dành cho khách hàng VIP thành KM00004 - Dành cho khách hàng VIP', '::1', '2026-12-09 17:02:54'),
(71, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-12-09 22:54:46'),
(72, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-12-09 22:55:50'),
(73, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-12-09 23:06:50'),
(74, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::1', '2026-12-09 23:07:12'),
(75, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-12-09 23:08:26'),
(76, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-12-09 23:09:15'),
(77, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm nhà hàng', '::1', '2026-12-09 23:09:27'),
(78, NULL, 'CAP_NHAT', 'KHUYEN_MAI', '5', 'Cập nhật khuyến mãi KM00004 - Dành cho khách hàng VIP thành KM00004 - Dành cho khách hàng VIP', '::1', '2026-12-09 23:45:00'),
(79, NULL, 'THEM_MOI', 'PHIEU_XUAT', '222', 'Tạo phiếu xuất kho gồm 1 loại nguyên liệu. Lý do: het_han', '::1', '2026-12-15 21:38:45'),
(80, NULL, 'THEM_MOI', 'PHIEU_XUAT', '223', 'Tạo phiếu xuất kho gồm 1 loại nguyên liệu. Lý do: het_han', '::1', '2026-12-15 21:38:59'),
(81, NULL, 'THEM_MOI', 'PHIEU_NHAP', '77', 'Tạo phiếu nhập kho gồm 1 loại nguyên liệu', '::1', '2026-12-15 21:39:24'),
(82, NULL, 'THEM_MOI', 'PHIEU_NHAP', '78', 'Tạo phiếu nhập kho gồm 1 loại nguyên liệu', '::1', '2026-12-15 21:39:43'),
(83, NULL, 'CHE_BIEN', 'MON_AN', '13', 'Chế biến 1 phần món Canh rau ngót thịt bằm', '::ffff:192.168.101.4', '2026-12-18 22:53:15'),
(84, NULL, 'XOA', 'KHUYEN_MAI', '4', 'Xóa khuyến mãi 7/12 - Sinh Nhật 7/12', '::ffff:192.168.101.4', '2026-12-20 13:25:31'),
(85, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::ffff:192.168.101.4', '2026-12-20 20:47:17'),
(86, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::ffff:192.168.101.4', '2026-12-23 20:08:04'),
(87, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::ffff:192.168.101.4', '2026-12-23 20:08:52'),
(88, NULL, 'CAP_NHAT', 'KHUYEN_MAI', '5', 'Cập nhật khuyến mãi KM00004 - Dành cho khách hàng VIP thành KM00004 - Dành cho khách hàng VIP', '::ffff:192.168.101.4', '2026-12-23 20:09:43'),
(89, NULL, 'CAP_NHAT', 'KHUYEN_MAI', '5', 'Cập nhật khuyến mãi KM00004 - Dành cho khách hàng VIP thành KM00004 - Dành cho khách hàng VIP', '::ffff:192.168.101.4', '2026-12-23 20:10:09'),
(90, NULL, 'CAP_NHAT', 'NHAN_VIEN', '5', 'Cập nhật thông tin nhân viên Tuấn thành Tuấn', '::ffff:192.168.101.4', '2026-12-23 20:20:37'),
(91, NULL, 'THEM_MOI', 'PHIEU_XUAT', '251', 'Tạo phiếu xuất kho gồm 1 loại nguyên liệu. Lý do: het_han', '::ffff:192.168.101.4', '2026-12-23 21:46:34'),
(92, NULL, 'THEM_MOI', 'PHIEU_XUAT', '252', 'Tạo phiếu xuất kho gồm 1 loại nguyên liệu. Lý do: het_han', '::ffff:192.168.101.4', '2026-12-23 21:46:51'),
(93, NULL, 'THEM_MOI', 'PHIEU_XUAT', '253', 'Tạo phiếu xuất kho gồm 1 loại nguyên liệu. Lý do: het_han', '::ffff:192.168.101.4', '2026-12-23 21:47:15'),
(94, NULL, 'THEM_MOI', 'PHIEU_XUAT', '254', 'Tạo phiếu xuất kho gồm 1 loại nguyên liệu. Lý do: het_han', '::ffff:192.168.101.4', '2026-12-23 21:47:30'),
(95, NULL, 'THEM_MOI', 'PHIEU_NHAP', '79', 'Tạo phiếu nhập kho gồm 1 loại nguyên liệu', '::ffff:192.168.101.4', '2026-12-23 21:47:58'),
(96, NULL, 'THEM_MOI', 'PHIEU_NHAP', '80', 'Tạo phiếu nhập kho gồm 1 loại nguyên liệu', '::ffff:192.168.101.4', '2026-12-23 21:48:13'),
(97, NULL, 'THEM_MOI', 'PHIEU_NHAP', '81', 'Tạo phiếu nhập kho gồm 1 loại nguyên liệu', '::ffff:192.168.101.4', '2026-12-23 21:48:34'),
(98, NULL, 'THEM_MOI', 'PHIEU_NHAP', '82', 'Tạo phiếu nhập kho gồm 1 loại nguyên liệu', '::ffff:192.168.101.4', '2026-12-23 21:48:57'),
(99, NULL, 'CAP_NHAT', 'MON_AN', '14', 'Cập nhật món ăn Rau muống xào tỏi thành Rau muống xào tỏi', '::ffff:192.168.101.4', '2026-12-23 21:49:56'),
(100, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::ffff:192.168.101.4', '2026-12-23 21:51:20'),
(101, NULL, 'CAP_NHAT', 'BAN_AN', '25', 'Cập nhật thông tin bàn ST03', '::ffff:192.168.101.4', '2026-12-23 22:39:43'),
(102, NULL, 'CAP_NHAT', 'BAN_AN', '4', 'Cập nhật thông tin bàn VIP01', '::ffff:192.168.101.4', '2026-12-23 22:40:02'),
(103, 5, 'CAP_NHAT', 'CAI_DAT', NULL, 'Cập nhật cấu hình nhóm đặt bàn', '::ffff:192.168.101.4', '2026-12-23 22:53:03'),
(104, NULL, 'CAP_NHAT', 'DANH_MUC', '2', 'Cập nhật danh mục Món mặn thành Món mặn1', '::ffff:192.168.101.4', '2026-12-24 14:12:09'),
(105, NULL, 'CAP_NHAT', 'DANH_MUC', '2', 'Cập nhật danh mục Món mặn1 thành Món mặn', '::ffff:192.168.101.4', '2026-12-24 14:16:41'),
(106, NULL, 'CAP_NHAT', 'DANH_MUC', '2', 'Cập nhật danh mục Món mặn thành Món mặn', '::ffff:192.168.101.4', '2026-12-24 14:17:11'),
(107, NULL, 'CAP_NHAT', 'DANH_MUC', '2', 'Cập nhật danh mục Món mặn thành Món mặn', '::ffff:192.168.101.4', '2026-12-24 14:17:34'),
(108, NULL, 'CAP_NHAT', 'DANH_MUC', '2', 'Cập nhật danh mục Món mặn thành Món mặn', '::ffff:192.168.101.4', '2026-12-24 14:20:05'),
(109, NULL, 'CAP_NHAT', 'DANH_MUC', '2', 'Cập nhật danh mục Món mặn thành Món mặn', '::ffff:192.168.101.4', '2026-12-24 14:20:27'),
(110, NULL, 'CAP_NHAT', 'DANH_MUC', '3', 'Cập nhật danh mục Món kho thành Món kho', '::ffff:192.168.101.4', '2026-12-24 14:20:31'),
(111, NULL, 'CAP_NHAT', 'DANH_MUC', '3', 'Cập nhật danh mục Món kho thành Món kho', '::ffff:192.168.101.4', '2026-12-24 14:24:30'),
(112, NULL, 'CAP_NHAT', 'MON_AN', '17', 'Cập nhật món ăn Trái cây theo mùa thành Trái cây theo mùa', '::ffff:192.168.101.4', '2026-12-24 14:31:15');

-- --------------------------------------------------------

--
-- Table structure for table `phieu_nhap_kho`
--

DROP TABLE IF EXISTS `phieu_nhap_kho`;
CREATE TABLE IF NOT EXISTS `phieu_nhap_kho` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_phieu` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `nhan_vien_id` int UNSIGNED NOT NULL,
  `ngay_nhap` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `tong_tien` decimal(14,2) NOT NULL DEFAULT '0.00',
  `ghi_chu` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_phieu` (`ma_phieu`),
  KEY `nhan_vien_id` (`nhan_vien_id`)
) ENGINE=InnoDB AUTO_INCREMENT=83 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Phiếu nhập kho';

--
-- Dumping data for table `phieu_nhap_kho`
--

INSERT INTO `phieu_nhap_kho` (`id`, `ma_phieu`, `nhan_vien_id`, `ngay_nhap`, `tong_tien`, `ghi_chu`) VALUES
(57, 'PN1796027433042', 5, '2026-11-30 15:30:33', 100000.00, 'Nhập bổ sung nguyên liệu: Bắp'),
(58, 'PN1796027453840', 5, '2026-11-30 15:30:53', 50000.00, 'Nhập bổ sung nguyên liệu: Bắp'),
(59, 'PN1796027568090', 5, '2026-11-30 15:32:48', 750000.00, 'Nhập bổ sung nguyên liệu: Thịt heo'),
(60, 'PN1796027626015', 5, '2026-11-30 15:33:46', 100000.00, 'Nhập bổ sung nguyên liệu: Cá lóc'),
(61, 'PN1796027668415', 5, '2026-11-30 15:34:28', 50000.00, 'Nhập bổ sung nguyên liệu: Dầu ăn'),
(62, 'PN1796027694382', 5, '2026-11-30 15:34:54', 30000.00, 'Nhập bổ sung nguyên liệu: Đường'),
(63, 'PN1796027715152', 5, '2026-11-30 15:35:15', 1500000.00, 'Nhập bổ sung nguyên liệu: Gạo ST25'),
(64, 'PN1796027738018', 5, '2026-11-30 15:35:38', 500000.00, 'Nhập bổ sung nguyên liệu: Hành lá'),
(65, 'PN1796027747778', 5, '2026-11-30 15:35:47', 350000.00, 'Nhập bổ sung nguyên liệu: Nước mắm'),
(66, 'PN1796027784812', 5, '2026-11-30 15:36:24', 700000.00, 'Nhập bổ sung nguyên liệu: Nước mắm'),
(67, 'PN1796027801463', 5, '2026-11-30 15:36:41', 120000.00, 'Nhập bổ sung nguyên liệu: Rau muống'),
(68, 'PN1796027819687', 5, '2026-11-30 15:36:59', 500000.00, 'Nhập bổ sung nguyên liệu: Thịt'),
(69, 'PN1796027837165', 5, '2026-11-30 15:37:17', 5000000.00, 'Nhập bổ sung nguyên liệu: Thịt bò'),
(70, 'PN1796027895668', 5, '2026-11-30 15:38:15', 45000.00, 'Nhập bổ sung nguyên liệu: Bắp'),
(71, 'PN1796655955518', 5, '2026-12-07 22:05:55', 100000.00, 'Nhập bổ sung nguyên liệu: Bắp'),
(72, 'PN1796655985140', 5, '2026-12-07 22:06:25', 75000.00, 'Nhập bổ sung nguyên liệu: Hành lá'),
(73, 'PN1796656006369', 5, '2026-12-07 22:06:46', 130000.00, 'Nhập bổ sung nguyên liệu: Rau muống'),
(74, 'PN1796656035919', 5, '2026-12-07 22:07:15', 2400000.00, 'Nhập bổ sung nguyên liệu: Thịt'),
(75, 'PN1796656064010', 5, '2026-12-07 22:07:44', 5000000.00, 'Nhập bổ sung nguyên liệu: Thịt bò'),
(76, 'PN1796656083537', 5, '2026-12-07 22:08:03', 3000000.00, 'Nhập bổ sung nguyên liệu: Thịt heo'),
(77, 'PN1797345564613', 5, '2026-12-15 21:39:24', 100000.00, 'Nhập bổ sung nguyên liệu: Hành lá'),
(78, 'PN1797345583198', 5, '2026-12-15 21:39:43', 100000.00, 'Nhập bổ sung nguyên liệu: Rau muống'),
(79, 'PN1798037278518', 5, '2026-12-23 21:47:58', 150000.00, 'Nhập bổ sung nguyên liệu: Bắp'),
(80, 'PN1798037293587', 5, '2026-12-23 21:48:13', 100000.00, 'Nhập bổ sung nguyên liệu: Hành lá'),
(81, 'PN1798037314057', 5, '2026-12-23 21:48:34', 200000.00, 'Nhập bổ sung nguyên liệu: Rau muống'),
(82, 'PN1798037337051', 5, '2026-12-23 21:48:57', 2400000.00, 'Nhập bổ sung nguyên liệu: Thịt heo');

-- --------------------------------------------------------

--
-- Table structure for table `phieu_xuat_kho`
--

DROP TABLE IF EXISTS `phieu_xuat_kho`;
CREATE TABLE IF NOT EXISTS `phieu_xuat_kho` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_phieu` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `nhan_vien_id` int UNSIGNED NOT NULL,
  `ngay_xuat` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ly_do` enum('che_bien','hu_hong','het_han','dieu_chinh','khac') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'che_bien',
  `ghi_chu` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `chi_tiet_goi_mon_id` bigint DEFAULT NULL,
  `chi_tiet_dat_ban_id` int UNSIGNED DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma_phieu` (`ma_phieu`),
  UNIQUE KEY `uq_phieu_xuat_chi_tiet` (`chi_tiet_goi_mon_id`),
  UNIQUE KEY `uq_phieu_xuat_chi_tiet_dat_ban` (`chi_tiet_dat_ban_id`),
  KEY `nhan_vien_id` (`nhan_vien_id`)
) ENGINE=InnoDB AUTO_INCREMENT=268 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Phiếu xuất kho';

--
-- Dumping data for table `phieu_xuat_kho`
--

INSERT INTO `phieu_xuat_kho` (`id`, `ma_phieu`, `nhan_vien_id`, `ngay_xuat`, `ly_do`, `ghi_chu`, `chi_tiet_goi_mon_id`, `chi_tiet_dat_ban_id`) VALUES
(100, 'PX1796029001424', 5, '2026-11-30 15:56:41', 'hu_hong', 'Xuất kho nguyên liệu: Bắp', NULL, NULL),
(101, 'PX1796049915983', 3, '2026-11-30 21:45:15', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 361, NULL),
(102, 'PX1796049916021', 3, '2026-11-30 21:45:16', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 362, NULL),
(103, 'PX1796049916036', 3, '2026-11-30 21:45:16', 'che_bien', 'Chế biến 1 phần Cơm niêu truyền thống', 363, NULL),
(104, 'PX1796049916050', 3, '2026-11-30 21:45:16', 'che_bien', 'Chế biến 1 phần Canh rau ngót thịt bằm', 364, NULL),
(105, 'PX1796054874682', 3, '2026-11-30 23:07:54', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 365, NULL),
(106, 'PX1796131205384', 3, '2026-12-01 20:20:05', 'che_bien', 'Chế biến trước 1 phần Rau câu dừa (đặt bàn 86)', NULL, 143),
(107, 'PX1796134012723', 3, '2026-12-01 21:06:52', 'che_bien', 'Chế biến 1 phần Rau câu dừa', 367, NULL),
(108, 'PX1796134098450', 3, '2026-12-01 21:08:18', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 368, NULL),
(109, 'PX1796134193362', 3, '2026-12-01 21:09:53', 'che_bien', 'Chế biến 1 phần Rau câu dừa', 369, NULL),
(110, 'PX1796137154864', 3, '2026-12-01 21:59:14', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 370, NULL),
(111, 'PX1796137154890', 3, '2026-12-01 21:59:14', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 371, NULL),
(112, 'PX1796137154905', 3, '2026-12-01 21:59:14', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 372, NULL),
(113, 'PX1796137154917', 3, '2026-12-01 21:59:14', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 373, NULL),
(114, 'PX1796137154929', 3, '2026-12-01 21:59:14', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 374, NULL),
(115, 'PX1796137154940', 3, '2026-12-01 21:59:14', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 375, NULL),
(116, 'PX1796201402686', 3, '2026-12-02 15:50:02', 'che_bien', 'Chế biến trước 1 phần Bò lúc lắc (đặt bàn 88)', NULL, 145),
(117, 'PX1796201403691', 3, '2026-12-02 15:50:03', 'che_bien', 'Chế biến trước 1 phần Canh chua cá (đặt bàn 88)', NULL, 146),
(118, 'PX1796201787483', 3, '2026-12-02 15:56:27', 'che_bien', 'Chế biến 1 phần Canh rau ngót thịt bằm', 376, NULL),
(119, 'PX1796201787504', 3, '2026-12-02 15:56:27', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 377, NULL),
(120, 'PX1796201818868', 3, '2026-12-02 15:56:58', 'che_bien', 'Chế biến 1 phần Cá kho tộ', 378, NULL),
(121, 'PX1796201818883', 3, '2026-12-02 15:56:58', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 379, NULL),
(122, 'PX1796202899673', 3, '2026-12-02 16:14:59', 'che_bien', 'Chế biến trước 1 phần Bò lúc lắc (đặt bàn 89)', NULL, 147),
(123, 'PX1796202900537', 3, '2026-12-02 16:15:00', 'che_bien', 'Chế biến trước 1 phần Bò xào hành tây (đặt bàn 89)', NULL, 148),
(124, 'PX1796202901957', 3, '2026-12-02 16:15:01', 'che_bien', 'Chế biến trước 1 phần Canh chua cá (đặt bàn 89)', NULL, 149),
(125, 'PX1796202902851', 3, '2026-12-02 16:15:02', 'che_bien', 'Chế biến trước 1 phần Cá kho tộ (đặt bàn 89)', NULL, 150),
(126, 'PX1796203022774', 3, '2026-12-02 16:17:02', 'che_bien', 'Chế biến trước 1 phần Cá kho tộ (đặt bàn 90)', NULL, 151),
(127, 'PX1796204430492', 3, '2026-12-02 16:40:30', 'che_bien', 'Chế biến trước 1 phần Bò xào hành tây (đặt bàn 91)', NULL, 152),
(128, 'PX1796204559311', 3, '2026-12-02 16:42:39', 'che_bien', 'Chế biến trước 1 phần Canh chua cá (đặt bàn 91)', NULL, 153),
(129, 'PX1796204847602', 3, '2026-12-02 16:47:27', 'che_bien', 'Chế biến trước 1 phần Bò lúc lắc (đặt bàn 92)', NULL, 154),
(130, 'PX1796204848742', 3, '2026-12-02 16:47:28', 'che_bien', 'Chế biến trước 1 phần Bò xào hành tây (đặt bàn 92)', NULL, 155),
(131, 'PX1796204849786', 3, '2026-12-02 16:47:29', 'che_bien', 'Chế biến trước 1 phần Canh chua cá (đặt bàn 92)', NULL, 156),
(132, 'PX1796204911906', 3, '2026-12-02 16:48:31', 'che_bien', 'Chế biến trước 1 phần Canh chua cá (đặt bàn 93)', NULL, 157),
(133, 'PX1796204913213', 3, '2026-12-02 16:48:33', 'che_bien', 'Chế biến trước 1 phần Bò lúc lắc (đặt bàn 93)', NULL, 158),
(134, 'PX1796209586438', 3, '2026-12-02 18:06:26', 'che_bien', 'Chế biến trước 1 phần Canh chua cá (đặt bàn 94)', NULL, 159),
(135, 'PX1796209587571', 3, '2026-12-02 18:06:27', 'che_bien', 'Chế biến trước 1 phần Cơm niêu cháy cạnh (đặt bàn 94)', NULL, 160),
(136, 'PX1796209781309', 3, '2026-12-02 18:09:41', 'che_bien', 'Chế biến 1 phần Bò xào hành tây', 382, NULL),
(137, 'PX1796209781320', 3, '2026-12-02 18:09:41', 'che_bien', 'Chế biến 1 phần Canh chua cá', 383, NULL),
(138, 'PX1796210327009', 3, '2026-12-02 18:18:47', 'che_bien', 'Chế biến 1 phần Sữa bắp', 384, NULL),
(139, 'PX1796219761594', 3, '2026-12-02 20:56:01', 'che_bien', 'Chế biến 2 phần Bò xào hành tây', 385, NULL),
(140, 'PX1796220241962', 3, '2026-12-02 21:04:01', 'che_bien', 'Chế biến 1 phần Canh rau ngót thịt bằm', 386, NULL),
(141, 'PX1796220241985', 3, '2026-12-02 21:04:01', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 387, NULL),
(142, 'PX1796224969232', 3, '2026-12-02 22:22:49', 'che_bien', 'Chế biến trước 1 phần Combo 55k (đặt bàn 97)', NULL, 164),
(143, 'PX1796294605678', 3, '2026-12-03 17:43:25', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 390, NULL),
(144, 'PX1796294605698', 3, '2026-12-03 17:43:25', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 391, NULL),
(145, 'PX1796649713241', 5, '2026-12-07 20:21:53', 'het_han', 'Xuất kho nguyên liệu: Bắp', NULL, NULL),
(146, 'PX1796649732777', 5, '2026-12-07 20:22:12', 'het_han', 'Xuất kho nguyên liệu: Bắp', NULL, NULL),
(147, 'PX1796651715579', 3, '2026-12-07 20:55:15', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 392, NULL),
(148, 'PX1796651715601', 3, '2026-12-07 20:55:15', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 393, NULL),
(149, 'PX1796651715618', 3, '2026-12-07 20:55:15', 'che_bien', 'Chế biến 1 phần Cá kho tộ', 394, NULL),
(150, 'PX1796651715632', 3, '2026-12-07 20:55:15', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 395, NULL),
(151, 'PX1796652397039', 3, '2026-12-07 21:06:37', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 396, NULL),
(152, 'PX1796652511083', 3, '2026-12-07 21:08:31', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 397, NULL),
(168, 'PX1796653894426', 3, '2026-12-07 21:31:34', 'che_bien', 'Chế biến 1 phần Rau câu dừa', 403, NULL),
(169, 'PX1796653895202', 3, '2026-12-07 21:31:35', 'che_bien', 'Chế biến 1 phần Rau câu dừa', 402, NULL),
(170, 'PX1796653923458', 3, '2026-12-07 21:32:03', 'che_bien', 'Chế biến 1 phần Rau câu dừa', 401, NULL),
(171, 'PX1796654048413', 5, '2026-12-07 21:34:08', 'hu_hong', 'Xuất kho nguyên liệu: Rau muống', NULL, NULL),
(172, 'PX1796654064927', 5, '2026-12-07 21:34:24', 'het_han', 'Xuất kho nguyên liệu: Thịt', NULL, NULL),
(173, 'PX1796654076587', 5, '2026-12-07 21:34:36', 'het_han', 'Xuất kho nguyên liệu: Thịt bò', NULL, NULL),
(174, 'PX1796654241353', 5, '2026-12-07 21:37:21', 'het_han', 'Xuất kho nguyên liệu: Thịt heo', NULL, NULL),
(175, 'PX1796654263511', 5, '2026-12-07 21:37:43', 'het_han', 'Xuất kho nguyên liệu: Hành lá', NULL, NULL),
(176, 'PX1796656126179', 3, '2026-12-07 22:08:46', 'che_bien', 'Chế biến 1 phần Cá kho tộ', 398, NULL),
(177, 'PX1796656126831', 3, '2026-12-07 22:08:46', 'che_bien', 'Chế biến 1 phần Cá kho tộ', 404, NULL),
(178, 'PX1796656128440', 3, '2026-12-07 22:08:48', 'che_bien', 'Chế biến 1 phần Bò xào hành tây', 399, NULL),
(179, 'PX1796656129672', 3, '2026-12-07 22:08:49', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 400, NULL),
(180, 'PX1796656174278', 3, '2026-12-07 22:09:34', 'che_bien', 'Chế biến trước 1 phần Bò lúc lắc (đặt bàn 103)', NULL, 172),
(181, 'PX1796656175692', 3, '2026-12-07 22:09:35', 'che_bien', 'Chế biến trước 1 phần Bò xào hành tây (đặt bàn 103)', NULL, 173),
(182, 'PX1796656603724', 3, '2026-12-07 22:16:43', 'che_bien', 'Chế biến trước 1 phần Bò xào hành tây (đặt bàn 104)', NULL, 174),
(183, 'PX1796656605050', 3, '2026-12-07 22:16:45', 'che_bien', 'Chế biến trước 1 phần Canh chua cá (đặt bàn 104)', NULL, 175),
(184, 'PX1796656606839', 3, '2026-12-07 22:16:46', 'che_bien', 'Chế biến trước 1 phần Cơm niêu cháy cạnh (đặt bàn 104)', NULL, 176),
(185, 'PX1796658174033', 3, '2026-12-07 22:42:54', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 410, NULL),
(186, 'PX1796658345066', 3, '2026-12-07 22:45:45', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 411, NULL),
(187, 'PX1796658346761', 3, '2026-12-07 22:45:46', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 412, NULL),
(188, 'PX1796658527750', 3, '2026-12-07 22:48:47', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 413, NULL),
(189, 'PX1796658765865', 3, '2026-12-07 22:52:45', 'che_bien', 'Chế biến trước 1 phần Rau câu dừa (đặt bàn 102)', NULL, 171),
(190, 'PX1796724187625', 3, '2026-12-08 17:03:07', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 414, NULL),
(191, 'PX1796724189321', 3, '2026-12-08 17:03:09', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 415, NULL),
(192, 'PX1796724522820', 3, '2026-12-08 17:08:42', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 416, NULL),
(193, 'PX1796724733534', 3, '2026-12-08 17:12:13', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 417, NULL),
(194, 'PX1796752598561', 3, '2026-12-09 00:56:38', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 418, NULL),
(195, 'PX1796813018803', 3, '2026-12-09 17:43:38', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 419, NULL),
(196, 'PX1796813020449', 3, '2026-12-09 17:43:40', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 420, NULL),
(197, 'PX1796814564125', 3, '2026-12-09 18:09:24', 'che_bien', 'Chế biến 1 phần Rau câu dừa', 421, NULL),
(198, 'PX1796815177174', 3, '2026-12-09 18:19:37', 'che_bien', 'Chế biến 1 phần Rau câu dừa', 422, NULL),
(199, 'PX1796832606860', 3, '2026-12-09 23:10:06', 'che_bien', 'Chế biến 1 phần Rau câu dừa', 423, NULL),
(200, 'PX1796833707553', 3, '2026-12-09 23:28:27', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 424, NULL),
(201, 'PX1796834133767', 3, '2026-12-09 23:35:33', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 425, NULL),
(202, 'PX1796836862856', 3, '2026-12-10 00:21:02', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 426, NULL),
(203, 'PX1796837587977', 3, '2026-12-10 00:33:07', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 427, NULL),
(204, 'PX1796837685894', 3, '2026-12-10 00:34:45', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 429, NULL),
(205, 'PX1796837694020', 3, '2026-12-10 00:34:54', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 430, NULL),
(206, 'PX1797345415924', 3, '2026-12-15 21:36:55', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 431, NULL),
(211, 'PX1797345425948', 3, '2026-12-15 21:37:05', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 433, NULL),
(222, 'PX1797345525224', 5, '2026-12-15 21:38:45', 'het_han', 'Xuất kho nguyên liệu: Hành lá', NULL, NULL),
(223, 'PX1797345539201', 5, '2026-12-15 21:38:59', 'het_han', 'Xuất kho nguyên liệu: Rau muống', NULL, NULL),
(224, 'PX1797345589755', 3, '2026-12-15 21:39:49', 'che_bien', 'Chế biến 1 phần Cơm niêu gia đình', 432, NULL),
(225, 'PX1797609195806', 1, '2026-12-18 22:53:15', 'che_bien', 'Chế biến 1 phần Canh rau ngót thịt bằm', NULL, NULL),
(226, 'PX1797842284965', 3, '2026-12-21 15:38:04', 'che_bien', 'Chế biến trước 1 phần Rau câu dừa (đặt bàn 108)', NULL, 183),
(227, 'PX1797842375524', 3, '2026-12-21 15:39:35', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 435, NULL),
(228, 'PX1797842602560', 3, '2026-12-21 15:43:22', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 438, NULL),
(229, 'PX1797842604204', 3, '2026-12-21 15:43:24', 'che_bien', 'Chế biến 1 phần Tôm rim mặn ngọt', 437, NULL),
(230, 'PX1797842605243', 3, '2026-12-21 15:43:25', 'che_bien', 'Chế biến 1 phần Tôm rim mặn ngọt', 436, NULL),
(231, 'PX1797843905661', 3, '2026-12-21 16:05:05', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 439, NULL),
(232, 'PX1797858144107', 3, '2026-12-21 20:02:24', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 440, NULL),
(233, 'PX1797858291940', 3, '2026-12-21 20:04:51', 'che_bien', 'Chế biến 1 phần Cơm niêu cháy cạnh', 442, NULL),
(234, 'PX1797858293178', 3, '2026-12-21 20:04:53', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 441, NULL),
(235, 'PX1797858908190', 3, '2026-12-21 20:15:08', 'che_bien', 'Chế biến 1 phần Cơm niêu cháy cạnh', 443, NULL),
(236, 'PX1797858975431', 3, '2026-12-21 20:16:15', 'che_bien', 'Chế biến 1 phần Rau câu dừa', 444, NULL),
(237, 'PX1797859289523', 3, '2026-12-21 20:21:29', 'che_bien', 'Chế biến 1 phần Tôm rim mặn ngọt', 445, NULL),
(238, 'PX1797859838936', 3, '2026-12-21 20:30:38', 'che_bien', 'Chế biến 1 phần Cơm niêu cháy cạnh', 447, NULL),
(239, 'PX1797859839972', 3, '2026-12-21 20:30:39', 'che_bien', 'Chế biến 1 phần Cơm niêu cháy cạnh', 446, NULL),
(240, 'PX1797859884917', 3, '2026-12-21 20:31:24', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 448, NULL),
(241, 'PX1797860603219', 3, '2026-12-21 20:43:23', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 449, NULL),
(242, 'PX1797861098279', 3, '2026-12-21 20:51:38', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 450, NULL),
(243, 'PX1797861508774', 3, '2026-12-21 20:58:28', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 451, NULL),
(244, 'PX1797863432438', 3, '2026-12-21 21:30:32', 'che_bien', 'Chế biến 1 phần Tôm rim mặn ngọt', 455, NULL),
(245, 'PX1797863433543', 3, '2026-12-21 21:30:33', 'che_bien', 'Chế biến 1 phần Tôm rim mặn ngọt', 454, NULL),
(246, 'PX1797863434427', 3, '2026-12-21 21:30:34', 'che_bien', 'Chế biến 1 phần Tôm rim mặn ngọt', 453, NULL),
(247, 'PX1797863435444', 3, '2026-12-21 21:30:35', 'che_bien', 'Chế biến 1 phần Tôm rim mặn ngọt', 452, NULL),
(248, 'PX1798036616952', 3, '2026-12-23 21:36:56', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 463, NULL),
(249, 'PX1798036619158', 3, '2026-12-23 21:36:59', 'che_bien', 'Chế biến 1 phần Đậu hũ chiên', 462, NULL),
(250, 'PX1798037063928', 3, '2026-12-23 21:44:23', 'che_bien', 'Chế biến 1 phần Gà chiên nước mắm', 464, NULL),
(251, 'PX1798037194149', 5, '2026-12-23 21:46:34', 'het_han', 'Xuất kho nguyên liệu: Bắp', NULL, NULL),
(252, 'PX1798037211517', 5, '2026-12-23 21:46:51', 'het_han', 'Xuất kho nguyên liệu: Hành lá', NULL, NULL),
(253, 'PX1798037235101', 5, '2026-12-23 21:47:15', 'het_han', 'Xuất kho nguyên liệu: Rau muống', NULL, NULL),
(254, 'PX1798037250549', 5, '2026-12-23 21:47:30', 'het_han', 'Xuất kho nguyên liệu: Thịt heo', NULL, NULL),
(255, 'PX1798037548067', 3, '2026-12-23 21:52:28', 'che_bien', 'Chế biến trước 1 phần Dành cho 4 người (đặt bàn 110)', NULL, 185),
(256, 'PX1798037554559', 3, '2026-12-23 21:52:34', 'che_bien', 'Chế biến trước 1 phần Rau câu dừa (đặt bàn 109)', NULL, 184),
(257, 'PX1798037659157', 3, '2026-12-23 21:54:19', 'che_bien', 'Chế biến 1 phần Cơm niêu cháy cạnh', 467, NULL),
(258, 'PX1798037660831', 3, '2026-12-23 21:54:20', 'che_bien', 'Chế biến 1 phần Cơm niêu cháy cạnh', 466, NULL),
(259, 'PX1798040432432', 3, '2026-12-23 22:40:32', 'che_bien', 'Chế biến 1 phần Sữa bắp', 472, NULL),
(260, 'PX1798040487762', 3, '2026-12-23 22:41:27', 'che_bien', 'Chế biến 1 phần Canh rau ngót thịt bằm', 473, NULL),
(261, 'PX1798040590162', 3, '2026-12-23 22:43:10', 'che_bien', 'Chế biến 1 phần Canh rau ngót thịt bằm', 474, NULL),
(262, 'PX1798041254057', 3, '2026-12-23 22:54:14', 'che_bien', 'Chế biến trước 1 phần Canh rau ngót thịt bằm (đặt bàn 111)', NULL, 186),
(263, 'PX1798041346569', 3, '2026-12-23 22:55:46', 'che_bien', 'Chế biến 1 phần Canh rau ngót thịt bằm', 476, NULL),
(264, 'PX1798099338059', 3, '2026-12-24 15:02:18', 'che_bien', 'Chế biến trước 1 phần Canh rau ngót thịt bằm (đặt bàn 113)', NULL, 187),
(265, 'PX1798099467413', 3, '2026-12-24 15:04:27', 'che_bien', 'Chế biến 1 phần Rau muống xào tỏi', 478, NULL),
(266, 'PX1798099646103', 3, '2026-12-24 15:07:26', 'che_bien', 'Chế biến 1 phần Rau muống xào tỏi', 480, NULL),
(267, 'PX1798099647577', 3, '2026-12-24 15:07:27', 'che_bien', 'Chế biến 1 phần Rau muống xào tỏi', 479, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `quyen`
--

DROP TABLE IF EXISTS `quyen`;
CREATE TABLE IF NOT EXISTS `quyen` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma` varchar(60) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `ten` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `phan_he` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma` (`ma`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Danh sách quyền chức năng';

--
-- Dumping data for table `quyen`
--

INSERT INTO `quyen` (`id`, `ma`, `ten`, `phan_he`) VALUES
(1, 'QL_THUC_DON', 'Quản lý thực đơn', 'thuc_don'),
(2, 'QL_BAN', 'Quản lý bàn và khu vực', 'ban'),
(3, 'QL_DAT_BAN', 'Quản lý đặt bàn', 'dat_ban'),
(4, 'GOI_MON', 'Gọi món', 'order'),
(5, 'XEM_BEP', 'Xem màn hình bếp', 'bep'),
(6, 'CAP_NHAT_BEP', 'Cập nhật trạng thái món', 'bep'),
(7, 'QL_NHAN_VIEN', 'Quản lý nhân viên', 'nhan_vien'),
(8, 'QL_KHO', 'Quản lý kho nguyên liệu', 'kho'),
(9, 'THANH_TOAN', 'Thanh toán và hóa đơn', 'thanh_toan'),
(10, 'QL_KHUYEN_MAI', 'Quản lý khuyến mãi', 'khuyen_mai'),
(11, 'XEM_BAO_CAO', 'Xem thống kê và báo cáo', 'bao_cao');

-- --------------------------------------------------------

--
-- Table structure for table `thanh_toan`
--

DROP TABLE IF EXISTS `thanh_toan`;
CREATE TABLE IF NOT EXISTS `thanh_toan` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `hoa_don_id` int UNSIGNED NOT NULL,
  `phuong_thuc` enum('tien_mat','the','chuyen_khoan','vi_dien_tu') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `so_tien` decimal(14,2) NOT NULL,
  `ma_giao_dich` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nguoi_thu_id` int UNSIGNED NOT NULL,
  `ngay_thanh_toan` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `hoa_don_id` (`hoa_don_id`),
  KEY `nguoi_thu_id` (`nguoi_thu_id`),
  KEY `idx_tt_ngay` (`ngay_thanh_toan`,`phuong_thuc`)
) ENGINE=InnoDB AUTO_INCREMENT=131 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `thanh_toan`
--

INSERT INTO `thanh_toan` (`id`, `hoa_don_id`, `phuong_thuc`, `so_tien`, `ma_giao_dich`, `nguoi_thu_id`, `ngay_thanh_toan`) VALUES
(92, 181, 'tien_mat', 159600.00, NULL, 1, '2026-12-02 18:08:58'),
(93, 182, 'tien_mat', 221050.00, NULL, 1, '2026-12-02 18:21:58'),
(94, 183, 'tien_mat', 216600.00, NULL, 1, '2026-12-02 21:03:47'),
(95, 184, 'tien_mat', 96900.00, NULL, 1, '2026-12-02 21:04:54'),
(96, 185, 'tien_mat', 62700.00, NULL, 1, '2026-12-03 17:42:38'),
(97, 186, 'tien_mat', 239400.00, NULL, 1, '2026-12-03 17:44:07'),
(98, 191, 'tien_mat', 220590.00, NULL, 1, '2026-12-07 22:18:18'),
(99, 190, 'tien_mat', 97470.00, NULL, 1, '2026-12-07 22:21:11'),
(100, 192, 'tien_mat', 241110.00, NULL, 1, '2026-12-07 22:44:40'),
(101, 189, 'tien_mat', 445095.00, NULL, 1, '2026-12-07 22:44:47'),
(102, 188, 'tien_mat', 318465.00, NULL, 1, '2026-12-07 22:44:53'),
(103, 187, 'tien_mat', 462315.00, NULL, 1, '2026-12-07 22:45:00'),
(104, 194, 'tien_mat', 107730.00, NULL, 1, '2026-12-07 23:39:34'),
(105, 193, 'tien_mat', 215460.00, NULL, 1, '2026-12-07 23:39:43'),
(106, 195, 'tien_mat', 631800.00, NULL, 1, '2026-12-08 17:12:52'),
(107, 196, 'tien_mat', 119700.00, NULL, 1, '2026-12-09 00:57:08'),
(108, 197, 'tien_mat', 239400.00, NULL, 1, '2026-12-09 18:08:49'),
(109, 198, 'chuyen_khoan', 28500.00, 'SEPAY-106184418', 1, '2026-12-09 18:10:37'),
(110, 199, 'chuyen_khoan', 28500.00, 'SEPAY-106187055', 1, '2026-12-09 18:20:59'),
(111, 200, 'chuyen_khoan', 28500.00, 'SEPAY-106260838', 1, '2026-12-09 23:23:18'),
(112, 201, 'tien_mat', 205200.00, NULL, 1, '2026-12-09 23:28:56'),
(113, 202, 'tien_mat', 119700.00, NULL, 1, '2026-12-09 23:36:08'),
(114, 203, 'tien_mat', 131100.00, NULL, 1, '2026-12-10 00:34:34'),
(115, 204, 'tien_mat', 239400.00, NULL, 1, '2026-12-10 00:36:12'),
(116, 205, 'tien_mat', 370500.00, NULL, 1, '2026-12-17 16:53:19'),
(117, 206, 'chuyen_khoan', 12500.00, 'COC-DB7787882505176', 1, '2026-12-21 15:52:55'),
(118, 206, 'tien_mat', 204100.00, NULL, 1, '2026-12-21 15:52:55'),
(119, 207, 'tien_mat', 45600.00, NULL, 1, '2026-12-21 16:05:52'),
(120, 209, 'tien_mat', 182400.00, NULL, 1, '2026-12-21 21:04:37'),
(121, 208, 'tien_mat', 615600.00, NULL, 1, '2026-12-21 21:29:36'),
(122, 211, 'tien_mat', 601920.00, NULL, 1, '2026-12-21 22:32:14'),
(123, 210, 'tien_mat', 273600.00, NULL, 1, '2026-12-22 21:27:38'),
(124, 213, 'chuyen_khoan', 12500.00, 'COC-DB8035858113451', 1, '2026-12-23 22:09:05'),
(125, 213, 'tien_mat', 16000.00, NULL, 1, '2026-12-23 22:09:05'),
(126, 216, 'tien_mat', 402135.00, NULL, 1, '2026-12-23 22:52:06'),
(127, 217, 'chuyen_khoan', 4500.00, 'COC-DB8041211788633', 1, '2026-12-23 22:57:17'),
(128, 217, 'chuyen_khoan', 98100.00, 'SEPAY-109868692', 1, '2026-12-23 22:57:17'),
(129, 218, 'chuyen_khoan', 4500.00, 'COC-DB8095490643468', 1, '2026-12-24 15:59:09'),
(130, 218, 'tien_mat', 200700.00, NULL, 1, '2026-12-24 15:59:09');

-- --------------------------------------------------------

--
-- Table structure for table `thong_bao`
--

DROP TABLE IF EXISTS `thong_bao`;
CREATE TABLE IF NOT EXISTS `thong_bao` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `tieu_de` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `noi_dung` text COLLATE utf8mb4_unicode_ci,
  `loai` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tham_chieu_id` bigint DEFAULT NULL,
  `da_doc` tinyint(1) DEFAULT '0',
  `ngay_tao` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_thong_bao_loai_tham_chieu` (`loai`,`tham_chieu_id`),
  KEY `idx_thong_bao_ngay_tao` (`ngay_tao`),
  KEY `idx_thong_bao_da_doc` (`da_doc`)
) ENGINE=InnoDB AUTO_INCREMENT=228 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `thong_bao`
--

INSERT INTO `thong_bao` (`id`, `tieu_de`, `noi_dung`, `loai`, `tham_chieu_id`, `da_doc`, `ngay_tao`) VALUES
(1, 'Đơn hàng mới DON1794496214481349', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 65, 1, '2026-11-12 22:10:14'),
(2, 'Đơn hàng mới DON1794496663019342', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 66, 1, '2026-11-12 22:17:43'),
(3, 'Đơn hàng mới DON1794497259442502', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 67, 1, '2026-11-12 22:27:39'),
(4, 'Đơn hàng mới DON1794497322158117', 'Bàn B05 vừa được tạo đơn gọi món.', 'don_hang_moi', 68, 1, '2026-11-12 22:28:42'),
(5, 'Đơn hàng mới DON1794746953059755', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 69, 1, '2026-11-15 19:49:13'),
(6, 'Đơn hàng mới DON1794837505107576', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 70, 1, '2026-11-16 20:58:25'),
(7, 'Đơn hàng mới DON1794840072897978', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 71, 1, '2026-11-16 21:41:12'),
(8, 'Đơn hàng mới DON1794840727028931', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 72, 1, '2026-11-16 21:52:07'),
(9, 'Đơn hàng mới DON1794842457379397', 'Bàn B02 vừa được tạo đơn gọi món.', 'don_hang_moi', 73, 1, '2026-11-16 22:20:57'),
(10, 'Đơn hàng mới DON1794842906039743', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 74, 1, '2026-11-16 22:28:26'),
(11, 'Đơn hàng mới DON1794843521386873', 'Bàn B02 vừa được tạo đơn gọi món.', 'don_hang_moi', 75, 1, '2026-11-16 22:38:41'),
(12, 'Đơn hàng mới DON1794843543255454', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 76, 1, '2026-11-16 22:39:03'),
(13, 'Đơn hàng mới DON1794845739877651', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 77, 1, '2026-11-16 23:15:39'),
(14, 'Đơn hàng mới DON1794846825670720', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 78, 1, '2026-11-16 23:33:45'),
(15, 'Đơn hàng mới DON1794846919050729', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 79, 1, '2026-11-16 23:35:19'),
(16, 'Nguyên liệu sắp hết', 'Nguyên liệu \"Gạo ST25\" hiện còn 9.9 kg, mức tồn tối thiểu là 10 kg.', 'nguyen_lieu_sap_het', 1, 1, '2026-11-16 23:42:38'),
(17, 'Đặt bàn mới', 'Khách hàng tuan vo vừa đặt bàn ngày 2026-11-19 lúc 12:30, số lượng 2 khách.', 'dat_ban_moi', 53, 1, '2026-11-16 23:49:33'),
(18, 'Đơn DON1794846919050729 chờ thanh toán', 'Bàn B04 đã được lập hóa đơn và đang chờ thanh toán.', 'hoa_don_moi', 79, 1, '2026-11-16 23:51:02'),
(19, 'Đơn DON1794846825670720 chờ thanh toán', 'Bàn B03 đã được lập hóa đơn và đang chờ thanh toán.', 'hoa_don_moi', 78, 1, '2026-11-16 23:51:05'),
(20, 'Đơn hàng mới DON1794847880046910', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 80, 1, '2026-11-16 23:51:20'),
(21, 'Đơn hàng mới DON1794847935436863', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 81, 1, '2026-11-16 23:52:15'),
(22, 'Đơn hàng mới DON1794847981779815', 'Bàn B09 vừa được tạo đơn gọi món.', 'don_hang_moi', 82, 1, '2026-11-16 23:53:01'),
(23, 'Đơn hàng mới DON179484803552984', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 83, 1, '2026-11-16 23:53:55'),
(24, 'Đặt bàn mới', 'Khách hàng tuan vo vừa đặt bàn ngày 2026-11-19 lúc 10:00, số lượng 2 khách.', 'dat_ban_moi', 54, 1, '2026-11-16 23:54:43'),
(25, 'Đơn hàng mới DON1794848289264814', 'Bàn B08 vừa được tạo đơn gọi món.', 'don_hang_moi', 84, 1, '2026-11-16 23:58:09'),
(26, 'Đơn hàng hoàn thành', 'Đơn hàng #84 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 84, 1, '2026-11-16 23:58:59'),
(27, 'Đơn hàng mới DON1794848354051648', 'Bàn B02 vừa được tạo đơn gọi món.', 'don_hang_moi', 85, 1, '2026-11-16 23:59:14'),
(28, 'Đơn hàng mới DON1794848391713360', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 86, 1, '2026-11-16 23:59:51'),
(29, 'Đơn hàng hoàn thành', 'Đơn hàng #86 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 86, 1, '2026-11-17 00:00:12'),
(30, 'Đặt bàn mới', 'Khách hàng tuan vo vừa đặt bàn ngày 2026-11-19 lúc 12:30, số lượng 2 khách.', 'dat_ban_moi', 56, 1, '2026-11-17 00:01:29'),
(31, 'Đơn hàng mới DON1794848666331304', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 88, 1, '2026-11-17 00:04:26'),
(32, 'Đơn hàng mới DON1794914882967878', 'Bàn B05 vừa được tạo đơn gọi món.', 'don_hang_moi', 89, 1, '2026-11-17 18:28:02'),
(33, 'Cảnh báo nguyên liệu: Rau muống', 'Nguyên liệu Rau muống hiện còn 0.000 kg, đạt mức tồn tối thiểu 3.000 kg.', 'nguyen_lieu_sap_het', 5, 1, '2026-11-17 22:31:48'),
(34, 'Cảnh báo nguyên liệu: Thịt heo', 'Nguyên liệu Thịt heo hiện còn 0.000 kg, đạt mức tồn tối thiểu 5.000 kg.', 'nguyen_lieu_sap_het', 2, 1, '2026-11-17 22:32:18'),
(35, 'Cảnh báo nguyên liệu: Thịt bò', 'Nguyên liệu Thịt bò hiện còn 0.000 kg, đạt mức tồn tối thiểu 5.000 kg.', 'nguyen_lieu_sap_het', 3, 1, '2026-11-17 22:32:58'),
(36, 'Cảnh báo nguyên liệu: Hành lá', 'Nguyên liệu Hành lá hiện còn 0.000 kg, đạt mức tồn tối thiểu 1.000 kg.', 'nguyen_lieu_sap_het', 7, 1, '2026-11-17 22:33:11'),
(37, 'Cảnh báo nguyên liệu: Thịt', 'Nguyên liệu Thịt hiện còn 0.000 kg, đạt mức tồn tối thiểu 10.000 kg.', 'nguyen_lieu_sap_het', 11, 1, '2026-11-17 22:33:43'),
(38, 'Cảnh báo nguyên liệu: Cá lóc', 'Nguyên liệu Cá lóc hiện còn 0.000 kg, đạt mức tồn tối thiểu 3.000 kg.', 'nguyen_lieu_sap_het', 4, 1, '2026-11-17 22:34:24'),
(39, 'Cảnh báo nguyên liệu: Bắp', 'Nguyên liệu Bắp hiện còn 0.000 kg, đạt mức tồn tối thiểu 5.000 kg.', 'nguyen_lieu_sap_het', 12, 1, '2026-11-17 22:34:34'),
(40, 'Cảnh báo nguyên liệu: Đường', 'Nguyên liệu Đường hiện còn 0.000 kg, đạt mức tồn tối thiểu 2.000 kg.', 'nguyen_lieu_sap_het', 10, 1, '2026-11-17 22:34:57'),
(41, 'Cảnh báo nguyên liệu: Nước mắm', 'Nguyên liệu Nước mắm hiện còn 0.000 lít, đạt mức tồn tối thiểu 2.000 lít.', 'nguyen_lieu_sap_het', 9, 1, '2026-11-17 22:35:04'),
(42, 'Cảnh báo nguyên liệu: Dầu ăn', 'Nguyên liệu Dầu ăn hiện còn 0.000 lít, đạt mức tồn tối thiểu 2.000 lít.', 'nguyen_lieu_sap_het', 8, 1, '2026-11-17 22:38:29'),
(43, 'Đơn hàng hoàn thành', 'Đơn hàng #89 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 89, 1, '2026-11-17 22:46:32'),
(44, 'Đơn hàng hoàn thành', 'Đơn hàng #88 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 88, 1, '2026-11-17 22:47:04'),
(45, 'Đơn hàng hoàn thành', 'Đơn hàng #87 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 87, 1, '2026-11-17 22:47:13'),
(46, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-17 lúc 23:00, số lượng 4 khách.', 'dat_ban_moi', 57, 1, '2026-11-17 22:53:25'),
(47, 'Đơn hàng mới DON179493103608247', 'Bàn B05 vừa được tạo đơn gọi món.', 'don_hang_moi', 90, 1, '2026-11-17 22:57:16'),
(48, 'Đơn hàng hoàn thành', 'Đơn hàng #90 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 90, 1, '2026-11-18 23:08:34'),
(49, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-18 lúc 10:00, số lượng 6 khách.', 'dat_ban_moi', 58, 1, '2026-11-18 08:03:30'),
(50, 'Đơn hàng mới DON1794966859858175', 'Bàn B09 vừa được tạo đơn gọi món.', 'don_hang_moi', 91, 1, '2026-11-18 08:54:19'),
(51, 'Đơn hàng mới DON1794968113884125', 'Bàn B08 vừa được tạo đơn gọi món.', 'don_hang_moi', 92, 1, '2026-11-18 09:15:13'),
(52, 'Đơn hàng hoàn thành', 'Đơn hàng #91 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 91, 1, '2026-11-18 09:15:31'),
(53, 'Đơn hàng hoàn thành', 'Đơn hàng #92 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 92, 1, '2026-11-18 09:16:29'),
(54, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-18 lúc 10:00, số lượng 2 khách.', 'dat_ban_moi', 59, 1, '2026-11-18 09:19:58'),
(55, 'Đơn hàng mới DON1794970769287559', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 93, 1, '2026-11-18 09:59:29'),
(56, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-18 lúc 10:30, số lượng 2 khách.', 'dat_ban_moi', 60, 1, '2026-11-18 10:03:12'),
(57, 'Đơn hàng mới DON1794971446672354', 'Bàn ST05 vừa được tạo đơn gọi món.', 'don_hang_moi', 94, 1, '2026-11-18 10:10:46'),
(58, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-18 lúc 10:30, số lượng 2 khách.', 'dat_ban_moi', 61, 1, '2026-11-18 10:12:07'),
(59, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-18 lúc 10:30, số lượng 2 khách.', 'dat_ban_moi', 62, 1, '2026-11-18 10:12:46'),
(60, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-18 lúc 10:30, số lượng 2 khách.', 'dat_ban_moi', 63, 1, '2026-11-18 10:13:36'),
(61, 'Đơn hàng mới DON1794971640477730', 'Bàn B08 vừa được tạo đơn gọi món.', 'don_hang_moi', 95, 1, '2026-11-18 10:14:00'),
(62, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-18 lúc 10:30, số lượng 2 khách.', 'dat_ban_moi', 64, 1, '2026-11-18 10:14:59'),
(63, 'Đơn hàng mới DON17949717560961', 'Bàn VIP04 vừa được tạo đơn gọi món.', 'don_hang_moi', 96, 1, '2026-11-18 10:15:56'),
(64, 'Đơn hàng hoàn thành', 'Đơn hàng #96 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 96, 1, '2026-11-19 00:43:22'),
(65, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-19 lúc 10:00, số lượng 2 khách.', 'dat_ban_moi', 65, 1, '2026-11-19 00:58:28'),
(66, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-19 lúc 10:30, số lượng 2 khách.', 'dat_ban_moi', 66, 1, '2026-11-19 09:50:50'),
(67, 'Đơn hàng mới DON1795056797031938', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 97, 1, '2026-11-19 09:53:17'),
(68, 'Đơn hàng mới DON179505814988168', 'Bàn ST02 vừa được tạo đơn gọi món.', 'don_hang_moi', 98, 1, '2026-11-19 10:15:49'),
(69, 'Đơn hàng hoàn thành', 'Đơn hàng #98 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 98, 1, '2026-11-19 10:32:08'),
(70, 'Đơn hàng hoàn thành', 'Đơn hàng #97 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 97, 1, '2026-11-19 10:32:19'),
(71, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-19 lúc 11:00, số lượng 2 khách.', 'dat_ban_moi', 67, 1, '2026-11-19 10:43:14'),
(72, 'Đơn hàng mới DON1795059828267164', 'Bàn VIP04 vừa được tạo đơn gọi món.', 'don_hang_moi', 99, 1, '2026-11-19 10:43:48'),
(73, 'Đơn hàng hoàn thành', 'Đơn hàng #99 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 99, 1, '2026-11-19 10:46:53'),
(74, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-19 lúc 11:00, số lượng 12 khách.', 'dat_ban_moi', 68, 1, '2026-11-19 10:52:40'),
(75, 'Đơn hàng mới DON1795060380006745', 'Bàn VIP04 vừa được tạo đơn gọi món.', 'don_hang_moi', 100, 1, '2026-11-19 10:53:00'),
(76, 'Đơn hàng hoàn thành', 'Đơn hàng #100 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 100, 1, '2026-11-19 11:02:04'),
(77, 'Đơn hàng mới DON179507480002791', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 101, 1, '2026-11-19 14:53:20'),
(78, 'Đặt bàn mới', 'Khách hàng Tuấn vừa đặt bàn ngày 2026-11-19 lúc 17:00, số lượng 2 khách.', 'dat_ban_moi', 69, 1, '2026-11-19 15:12:01'),
(79, 'Đơn hàng hoàn thành', 'Đơn hàng #101 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 101, 1, '2026-11-21 12:42:07'),
(80, 'Đặt bàn mới', 'Khách hàng tuan vo vừa đặt bàn ngày 2026-11-25 lúc 23:00, số lượng 2 khách. Cần cọc 36.000 ₫ (mã DB5620644895583).', 'dat_ban_moi', 70, 1, '2026-11-25 22:30:44'),
(81, 'Đặt bàn mới', 'Khách hàng tuan vo vừa đặt bàn ngày 2026-11-25 lúc 23:00, số lượng 2 khách. Cần cọc 22.500 ₫ (mã DB5622105198172).', 'dat_ban_moi', 71, 1, '2026-11-25 22:55:05'),
(82, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 16:30, số lượng 2 khách. Cần cọc 51.000 ₫ (mã DB5683790198955).', 'dat_ban_moi', 72, 1, '2026-11-26 16:03:10'),
(83, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 16:30, số lượng 2 khách. Cần cọc 36.000 ₫ (mã DB5685282394886).', 'dat_ban_moi', 73, 1, '2026-11-26 16:28:02'),
(84, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 19:30, số lượng 2 khách.', 'dat_ban_moi', 74, 1, '2026-11-26 16:29:27'),
(85, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 17:00, số lượng 2 khách. Cần cọc 36.000 ₫ (mã DB5685441699940).', 'dat_ban_moi', 75, 1, '2026-11-26 16:30:41'),
(86, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 17:00, số lượng 2 khách. Cần cọc 22.500 ₫ (mã DB5687039116369).', 'dat_ban_moi', 76, 1, '2026-11-26 16:57:19'),
(87, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 17:30, số lượng 2 khách. Cần cọc 10.500 ₫ (mã DB5687522633483).', 'dat_ban_moi', 77, 1, '2026-11-26 17:05:22'),
(88, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 17:30, số lượng 2 khách. Cần cọc 7.500 ₫ (mã DB5687920217756).', 'dat_ban_moi', 78, 1, '2026-11-26 17:12:00'),
(89, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 22:00, số lượng 2 khách. Cần cọc 7.500 ₫ (mã DB5704114095445).', 'dat_ban_moi', 79, 1, '2026-11-26 21:41:54'),
(90, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 22:00, số lượng 2 khách. Cần cọc 7.500 ₫ (mã DB5704709493632).', 'dat_ban_moi', 80, 1, '2026-11-26 21:51:49'),
(91, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-26 lúc 22:30, số lượng 2 khách. Cần cọc 15.000 ₫ (mã DB5706464085281).', 'dat_ban_moi', 81, 1, '2026-11-26 22:21:04'),
(92, 'Đơn hàng mới DON1795706725523997', 'Bàn ST02 vừa được tạo đơn gọi món.', 'don_hang_moi', 102, 1, '2026-11-26 22:25:25'),
(93, 'Đơn hàng hoàn thành', 'Đơn hàng #102 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 102, 1, '2026-11-28 17:18:28'),
(94, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-28 lúc 17:30, số lượng 2 khách. Cần cọc 7.500 ₫ (mã DB5861179422889).', 'dat_ban_moi', 82, 1, '2026-11-28 17:19:39'),
(95, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-11-28 lúc 18:00, số lượng 2 khách. Cần cọc 7.500 ₫ (mã DB5861884968736).', 'dat_ban_moi', 83, 1, '2026-11-28 17:31:24'),
(96, 'Đơn hàng mới DON1795962628503126', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 103, 1, '2026-11-29 21:30:28'),
(97, 'Đơn hàng hoàn thành', 'Đơn hàng #103 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 103, 1, '2026-11-29 21:44:30'),
(98, 'Đơn hàng mới DON1795964802065413', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 104, 1, '2026-11-29 22:06:42'),
(99, 'Đơn hàng hoàn thành', 'Đơn hàng #104 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 104, 1, '2026-11-30 00:38:48'),
(100, 'Đặt bàn mới', 'Khách hàng Tuấn vừa đặt bàn ngày 2026-11-30 lúc 20:00, số lượng 2 khách.', 'dat_ban_moi', 84, 1, '2026-11-30 19:37:05'),
(101, 'Đặt bàn mới', 'Khách hàng Tuấn vừa đặt bàn ngày 2026-11-30 lúc 20:00, số lượng 2 khách.', 'dat_ban_moi', 85, 1, '2026-11-30 19:38:38'),
(102, 'Đơn hàng mới DON1796049868947458', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 105, 1, '2026-11-30 21:44:28'),
(103, 'Đơn hàng hoàn thành', 'Đơn hàng #105 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 105, 1, '2026-12-01 20:10:05'),
(104, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-01 lúc 20:30, số lượng 2 khách. Cần cọc 2.500 ₫ (mã DB6131092519341).', 'dat_ban_moi', 86, 1, '2026-12-01 20:18:12'),
(105, 'Đơn hàng mới DON1796131226919775', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 106, 1, '2026-12-01 20:20:26'),
(106, 'Đơn hàng mới DON1796133979322616', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 107, 1, '2026-12-01 21:06:19'),
(107, 'Đơn hàng mới DON1796134088825160', 'Bàn B08 vừa được tạo đơn gọi món.', 'don_hang_moi', 108, 1, '2026-12-01 21:08:08'),
(108, 'Đơn hàng hoàn thành', 'Đơn hàng #108 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 108, 1, '2026-12-01 21:08:26'),
(109, 'Đơn hàng mới DON1796134183167278', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 109, 1, '2026-12-01 21:09:43'),
(110, 'Đơn hàng mới DON1796137066486290', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 110, 1, '2026-12-01 21:57:46'),
(111, 'Đơn hàng hoàn thành', 'Đơn hàng #110 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 110, 1, '2026-12-01 22:05:34'),
(112, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 17:00, số lượng 5 khách.', 'dat_ban_moi', 87, 1, '2026-12-02 15:47:03'),
(113, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 16:00, số lượng 5 khách.', 'dat_ban_moi', 88, 1, '2026-12-02 15:48:37'),
(114, 'Đơn hàng mới DON1796201439515259', 'Bàn VIP02 vừa được tạo đơn gọi món.', 'don_hang_moi', 111, 1, '2026-12-02 15:50:39'),
(115, 'Đơn hàng mới DON1796201765218389', 'Bàn VIP03 vừa được tạo đơn gọi món.', 'don_hang_moi', 112, 1, '2026-12-02 15:56:05'),
(116, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 16:30, số lượng 2 khách.', 'dat_ban_moi', 89, 1, '2026-12-02 16:14:19'),
(117, 'Đơn hàng mới DON1796202918097163', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 113, 1, '2026-12-02 16:15:18'),
(118, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 16:30, số lượng 2 khách.', 'dat_ban_moi', 90, 1, '2026-12-02 16:16:36'),
(119, 'Đơn hàng mới DON1796203010592610', 'Bàn ST02 vừa được tạo đơn gọi món.', 'don_hang_moi', 114, 1, '2026-12-02 16:16:50'),
(120, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 18:30, số lượng 2 khách.', 'dat_ban_moi', 91, 1, '2026-12-02 16:38:02'),
(121, 'Đơn hàng mới DON1796204571958734', 'Bàn ST03 vừa được tạo đơn gọi món.', 'don_hang_moi', 115, 1, '2026-12-02 16:42:51'),
(122, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 17:00, số lượng 2 khách.', 'dat_ban_moi', 92, 1, '2026-12-02 16:46:51'),
(123, 'Đơn hàng mới DON1796204833573144', 'Bàn ST02 vừa được tạo đơn gọi món.', 'don_hang_moi', 116, 1, '2026-12-02 16:47:13'),
(124, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 18:00, số lượng 2 khách.', 'dat_ban_moi', 93, 1, '2026-12-02 16:48:12'),
(125, 'Đơn hàng mới DON1796204921849140', 'Bàn ST03 vừa được tạo đơn gọi món.', 'don_hang_moi', 117, 1, '2026-12-02 16:48:41'),
(126, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 18:30, số lượng 2 khách.', 'dat_ban_moi', 94, 1, '2026-12-02 18:05:40'),
(127, 'Đơn hàng mới DON1796209607210643', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 118, 1, '2026-12-02 18:06:47'),
(128, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 19:00, số lượng 2 khách.', 'dat_ban_moi', 95, 1, '2026-12-02 18:07:47'),
(129, 'Đơn hàng hoàn thành', 'Đơn hàng #118 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 118, 1, '2026-12-02 18:08:58'),
(130, 'Đơn hàng mới DON1796209766811645', 'Bàn ST03 vừa được tạo đơn gọi món.', 'don_hang_moi', 119, 1, '2026-12-02 18:09:26'),
(131, 'Đơn hàng hoàn thành', 'Đơn hàng #119 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 119, 1, '2026-12-02 18:21:58'),
(132, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 21:00, số lượng 2 khách.', 'dat_ban_moi', 96, 1, '2026-12-02 20:55:34'),
(133, 'Đơn hàng mới DON1796219753269928', 'Bàn ST03 vừa được tạo đơn gọi món.', 'don_hang_moi', 120, 1, '2026-12-02 20:55:53'),
(134, 'Đơn hàng hoàn thành', 'Đơn hàng #120 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 120, 1, '2026-12-02 21:03:47'),
(135, 'Đơn hàng mới DON1796220236436584', 'Bàn ST03 vừa được tạo đơn gọi món.', 'don_hang_moi', 121, 1, '2026-12-02 21:03:56'),
(136, 'Đơn hàng hoàn thành', 'Đơn hàng #121 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 121, 1, '2026-12-02 21:04:54'),
(137, 'Đặt bàn mới', 'Khách hàng Võ Anh Tuấn vừa đặt bàn ngày 2026-12-02 lúc 22:30, số lượng 2 khách.', 'dat_ban_moi', 97, 1, '2026-12-02 22:22:34'),
(138, 'Đơn hàng mới DON1796224984776501', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 122, 1, '2026-12-02 22:23:04'),
(139, 'Đơn hàng hoàn thành', 'Đơn hàng #122 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 122, 1, '2026-12-03 17:42:38'),
(140, 'Đơn hàng mới DON1796294577003974', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 123, 1, '2026-12-03 17:42:57'),
(141, 'Đơn hàng hoàn thành', 'Đơn hàng #123 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 123, 1, '2026-12-03 17:44:07'),
(142, 'Đặt bàn mới', 'Khách hàng abc vừa đặt bàn ngày 2026-12-03 lúc 22:00, số lượng 2 khách.', 'dat_ban_moi', 98, 1, '2026-12-03 21:35:59'),
(143, 'Đặt bàn mới', 'Khách hàng abc vừa đặt bàn ngày 2026-12-03 lúc 22:00, số lượng 2 khách. Cần cọc 19.000 ₫ (mã DB6308681906939).', 'dat_ban_moi', 99, 1, '2026-12-03 21:38:01'),
(144, 'Đặt bàn mới', 'Khách hàng abc vừa đặt bàn ngày 2026-12-03 lúc 23:00, số lượng 2 khách. Cần cọc 34.000 ₫ (mã DB6311830433276).', 'dat_ban_moi', 100, 1, '2026-12-03 22:30:30'),
(145, 'Đặt bàn mới', 'Khách hàng abc vừa đặt bàn ngày 2026-12-04 lúc 21:00, số lượng 2 khách. Cần cọc 48.000 ₫ (mã DB6390633969109).', 'dat_ban_moi', 101, 1, '2026-12-04 20:23:54'),
(146, 'Đặt bàn mới', 'Khách hàng abc vừa đặt bàn ngày 2026-12-05 lúc 13:00, số lượng 4 khách. Cần cọc 5.000 ₫ (mã DB6449365184304).', 'dat_ban_moi', 102, 1, '2026-12-05 12:42:45'),
(148, 'Đơn hàng mới DON1796649935876311', 'Bàn B02 vừa được tạo đơn gọi món.', 'don_hang_moi', 124, 1, '2026-12-07 20:25:35'),
(149, 'Đơn hàng mới DON1796649965954186', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 125, 1, '2026-12-07 20:26:05'),
(150, 'Đặt bàn mới', 'Khách hàng abc vừa đặt bàn ngày 2026-12-07 lúc 22:00, số lượng 2 khách.', 'dat_ban_moi', 103, 1, '2026-12-07 21:02:21'),
(151, 'Đơn hàng mới DON1796653343675709', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 126, 1, '2026-12-07 21:22:23'),
(152, 'Đơn hàng mới DON1796653942902907', 'Bàn B05 vừa được tạo đơn gọi món.', 'don_hang_moi', 127, 1, '2026-12-07 21:32:22'),
(157, 'Đơn hàng mới DON1796656247737977', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 128, 1, '2026-12-07 22:10:47'),
(158, 'Đặt bàn mới', 'Khách hàng abc vừa đặt bàn ngày 2026-12-07 lúc 22:30, số lượng 2 khách.', 'dat_ban_moi', 104, 1, '2026-12-07 22:16:15'),
(159, 'Đơn hàng hoàn thành', 'Đơn hàng #128 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 128, 1, '2026-12-07 22:18:18'),
(160, 'Đơn hàng hoàn thành', 'Đơn hàng #127 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 127, 1, '2026-12-07 22:21:11'),
(161, 'Đơn hàng mới DON1796657522754849', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 129, 1, '2026-12-07 22:32:02'),
(162, 'Đơn hàng hoàn thành', 'Đơn hàng #129 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 129, 1, '2026-12-07 22:44:40'),
(163, 'Đơn hàng hoàn thành', 'Đơn hàng #126 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 126, 1, '2026-12-07 22:44:47'),
(164, 'Đơn hàng hoàn thành', 'Đơn hàng #125 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 125, 1, '2026-12-07 22:44:53'),
(165, 'Đơn hàng hoàn thành', 'Đơn hàng #124 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 124, 1, '2026-12-07 22:45:00'),
(166, 'Đơn hàng mới DON1796658303837379', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 130, 1, '2026-12-07 22:45:03'),
(167, 'Đơn hàng mới DON1796658503586660', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 131, 1, '2026-12-07 22:48:23'),
(168, 'Đơn hàng hoàn thành', 'Đơn hàng #131 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 131, 1, '2026-12-07 23:39:34'),
(169, 'Đơn hàng hoàn thành', 'Đơn hàng #130 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 130, 1, '2026-12-07 23:39:43'),
(170, 'Đơn hàng mới DON1796724105493250', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 132, 1, '2026-12-08 17:01:45'),
(171, 'Đơn hàng hoàn thành', 'Đơn hàng #132 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 132, 1, '2026-12-08 17:12:52'),
(172, 'Đơn hàng mới DON1796752592625732', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 133, 1, '2026-12-09 00:56:32'),
(173, 'Đơn hàng hoàn thành', 'Đơn hàng #133 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 133, 1, '2026-12-09 00:57:08'),
(174, 'Đơn hàng mới DON1796812984355265', 'Bàn B02 vừa được tạo đơn gọi món.', 'don_hang_moi', 134, 1, '2026-12-09 17:43:04'),
(175, 'Đơn hàng hoàn thành', 'Đơn hàng #134 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 134, 1, '2026-12-09 18:08:49'),
(176, 'Đơn hàng mới DON1796814553973359', 'Bàn B02 vừa được tạo đơn gọi món.', 'don_hang_moi', 135, 1, '2026-12-09 18:09:13'),
(177, 'Đơn hàng mới DON1796815163159402', 'Bàn B02 vừa được tạo đơn gọi món.', 'don_hang_moi', 136, 1, '2026-12-09 18:19:23'),
(178, 'Đơn hàng mới DON17968325958275', 'Bàn B02 vừa được tạo đơn gọi món.', 'don_hang_moi', 137, 1, '2026-12-09 23:09:55'),
(179, 'Đơn hàng mới DON1796833700872597', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 138, 1, '2026-12-09 23:28:20'),
(180, 'Đơn hàng hoàn thành', 'Đơn hàng #138 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 138, 1, '2026-12-09 23:28:56'),
(181, 'Đơn hàng mới DON1796834082553130', 'Bàn B02 vừa được tạo đơn gọi món.', 'don_hang_moi', 139, 1, '2026-12-09 23:34:42'),
(182, 'Đơn hàng hoàn thành', 'Đơn hàng #139 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 139, 1, '2026-12-09 23:36:08'),
(183, 'Đơn hàng mới DON1796836852700670', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 140, 1, '2026-12-10 00:20:52'),
(184, 'Đơn hàng hoàn thành', 'Đơn hàng #140 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 140, 1, '2026-12-10 00:34:34'),
(185, 'Đơn hàng mới DON1796837679843554', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 141, 1, '2026-12-10 00:34:39'),
(186, 'Đơn hàng hoàn thành', 'Đơn hàng #141 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 141, 1, '2026-12-10 00:36:12'),
(187, 'Đặt bàn mới', 'Khách hàng tuan vừa đặt bàn ngày 2026-12-15 lúc 22:00, số lượng 2 khách. Cần cọc 142.500 ₫ (mã DB7345267833348).', 'dat_ban_moi', 105, 1, '2026-12-15 21:34:27'),
(188, 'Đơn hàng mới DON1797345322818614', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 142, 1, '2026-12-15 21:35:22'),
(191, 'Đơn hàng hoàn thành', 'Đơn hàng #142 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 142, 1, '2026-12-17 16:53:19'),
(192, 'Đặt bàn mới', 'Khách hàng Anh Tuấn vừa đặt bàn ngày 2026-12-21 lúc 15:00, số lượng 3 khách. Cần cọc 12.500 ₫ (mã DB7786874734291).', 'dat_ban_moi', 106, 1, '2026-12-21 00:14:34'),
(193, 'Đặt bàn mới', 'Khách hàng Anh Tuấn vừa đặt bàn ngày 2026-12-21 lúc 15:00, số lượng 2 khách. Cần cọc 12.500 ₫ (mã DB7787202581108).', 'dat_ban_moi', 107, 1, '2026-12-21 00:20:02'),
(194, 'Đặt bàn mới', 'Khách hàng Anh Tuấn vừa đặt bàn ngày 2026-12-21 lúc 16:00, số lượng 2 khách. Cần cọc 12.500 ₫ (mã DB7787882505176).', 'dat_ban_moi', 108, 1, '2026-12-21 00:31:22'),
(195, 'Đơn hàng mới DON1797842299769202', 'Bàn VIP05 vừa được tạo đơn gọi món.', 'don_hang_moi', 143, 1, '2026-12-21 15:38:19'),
(196, 'Đơn hàng hoàn thành', 'Đơn hàng #143 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 143, 1, '2026-12-21 15:52:55'),
(197, 'Đơn hàng mới DON1797843899823976', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 144, 1, '2026-12-21 16:04:59'),
(198, 'Đơn hàng hoàn thành', 'Đơn hàng #144 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 144, 1, '2026-12-21 16:05:52'),
(199, 'Đơn hàng mới DON1797858126201180', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 145, 1, '2026-12-21 20:02:06'),
(200, 'Đơn hàng mới DON1797859878573477', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 146, 1, '2026-12-21 20:31:18'),
(201, 'Đơn hàng hoàn thành', 'Đơn hàng #146 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 146, 1, '2026-12-21 21:04:37'),
(202, 'Đơn hàng hoàn thành', 'Đơn hàng #145 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 145, 1, '2026-12-21 21:29:36'),
(203, 'Đơn hàng mới DON1797863424299959', 'Bàn B04 vừa được tạo đơn gọi món.', 'don_hang_moi', 147, 1, '2026-12-21 21:30:24'),
(204, 'Đơn hàng mới DON1797866201657236', 'Bàn B03 vừa được tạo đơn gọi món.', 'don_hang_moi', 148, 1, '2026-12-21 22:16:41'),
(205, 'Đơn hàng hoàn thành', 'Đơn hàng #148 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 148, 1, '2026-12-21 22:32:14'),
(206, 'Đơn hàng hoàn thành', 'Đơn hàng #147 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 147, 1, '2026-12-22 21:27:38'),
(207, 'Đặt bàn mới', 'Khách hàng tuan vừa đặt bàn ngày 2026-12-23 lúc 22:00, số lượng 2 khách. Cần cọc 12.500 ₫ (mã DB8035858113451).', 'dat_ban_moi', 109, 1, '2026-12-23 21:24:18'),
(208, 'Đơn hàng mới DON1798036605076398', 'Bàn VIP01 vừa được tạo đơn gọi món.', 'don_hang_moi', 149, 1, '2026-12-23 21:36:45'),
(213, 'Đặt bàn mới', 'Khách hàng tuan vừa đặt bàn ngày 2026-12-23 lúc 22:30, số lượng 2 khách.', 'dat_ban_moi', 110, 1, '2026-12-23 21:51:31'),
(214, 'Đơn hàng mới DON1798037592598858', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 150, 1, '2026-12-23 21:53:12'),
(215, 'Đơn hàng hoàn thành', 'Đơn hàng #150 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 150, 1, '2026-12-23 22:09:05'),
(216, 'Đơn hàng mới DON179803986265592', 'Bàn ST02 vừa được tạo đơn gọi món.', 'don_hang_moi', 151, 1, '2026-12-23 22:31:02'),
(217, 'Đơn hàng mới DON1798040478536869', 'Bàn ST04 vừa được tạo đơn gọi món.', 'don_hang_moi', 152, 1, '2026-12-23 22:41:18'),
(218, 'Đơn hàng mới DON1798040584867564', 'Bàn ST02 vừa được tạo đơn gọi món.', 'don_hang_moi', 153, 1, '2026-12-23 22:43:04'),
(219, 'Đơn hàng hoàn thành', 'Đơn hàng #153 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 153, 1, '2026-12-23 22:52:06'),
(220, 'Đặt bàn mới', 'Khách hàng tuan vừa đặt bàn ngày 2026-12-23 lúc 23:00, số lượng 2 khách. Cần cọc 4.500 ₫ (mã DB8041211788633).', 'dat_ban_moi', 111, 1, '2026-12-23 22:53:31'),
(221, 'Đặt bàn mới', 'Khách hàng tuan vừa đặt bàn ngày 2026-12-23 lúc 23:00, số lượng 2 khách.', 'dat_ban_moi', 112, 1, '2026-12-23 22:54:31'),
(222, 'Đơn hàng mới DON1798041322579559', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 154, 1, '2026-12-23 22:55:22'),
(223, 'Đơn hàng mới DON1798041336190200', 'Bàn ST02 vừa được tạo đơn gọi món.', 'don_hang_moi', 155, 1, '2026-12-23 22:55:36'),
(224, 'Đặt bàn mới', 'Khách hàng tuan vừa đặt bàn ngày 2026-12-24 lúc 15:00, số lượng 2 khách. Cần cọc 4.500 ₫ (mã DB8095490643468).', 'dat_ban_moi', 113, 0, '2026-12-24 13:58:10'),
(225, 'Đơn hàng mới DON1798099342009400', 'Bàn ST01 vừa được tạo đơn gọi món.', 'don_hang_moi', 156, 0, '2026-12-24 15:02:22'),
(226, 'Đơn hàng mới DON1798099611482303', 'Bàn ST02 vừa được tạo đơn gọi món.', 'don_hang_moi', 157, 0, '2026-12-24 15:06:51'),
(227, 'Đơn hàng hoàn thành', 'Đơn hàng #156 đã được thanh toán thành công.', 'don_hang_hoan_thanh', 156, 0, '2026-12-24 15:59:09');

-- --------------------------------------------------------

--
-- Table structure for table `vai_tro`
--

DROP TABLE IF EXISTS `vai_tro`;
CREATE TABLE IF NOT EXISTS `vai_tro` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `ten` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mo_ta` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ma` (`ma`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Chức vụ / vai trò';

--
-- Dumping data for table `vai_tro`
--

INSERT INTO `vai_tro` (`id`, `ma`, `ten`, `mo_ta`) VALUES
(1, 'ADMIN', 'Quản trị viên', 'Toàn quyền hệ thống'),
(2, 'PHUC_VU', 'Nhân viên phục vụ', 'Đặt bàn, gọi món, thanh toán'),
(3, 'BEP', 'Nhân viên bếp', 'Xem và cập nhật tiến độ chế biến');

-- --------------------------------------------------------

--
-- Table structure for table `vai_tro_quyen`
--

DROP TABLE IF EXISTS `vai_tro_quyen`;
CREATE TABLE IF NOT EXISTS `vai_tro_quyen` (
  `vai_tro_id` int UNSIGNED NOT NULL,
  `quyen_id` int UNSIGNED NOT NULL,
  PRIMARY KEY (`vai_tro_id`,`quyen_id`),
  KEY `quyen_id` (`quyen_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Phân quyền theo vai trò';

--
-- Dumping data for table `vai_tro_quyen`
--

INSERT INTO `vai_tro_quyen` (`vai_tro_id`, `quyen_id`) VALUES
(1, 1),
(1, 2),
(1, 3),
(2, 3),
(1, 4),
(2, 4),
(1, 5),
(2, 5),
(3, 5),
(1, 6),
(3, 6),
(1, 7),
(1, 8),
(1, 9),
(2, 9),
(1, 10),
(1, 11);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_doanh_thu_ngay`
-- (See below for the actual view)
--
DROP VIEW IF EXISTS `v_doanh_thu_ngay`;
CREATE TABLE IF NOT EXISTS `v_doanh_thu_ngay` (
`doanh_thu` decimal(36,2)
,`ngay` date
,`so_hoa_don` bigint
,`tong_giam_gia` decimal(36,2)
,`tong_phu_thu` decimal(37,2)
,`tong_thue` decimal(36,2)
,`tong_tien_hang` decimal(36,2)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_doanh_thu_thang`
-- (See below for the actual view)
--
DROP VIEW IF EXISTS `v_doanh_thu_thang`;
CREATE TABLE IF NOT EXISTS `v_doanh_thu_thang` (
`doanh_thu` decimal(36,2)
,`so_hoa_don` bigint
,`thang` varchar(7)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_man_hinh_bep`
-- (See below for the actual view)
--
DROP VIEW IF EXISTS `v_man_hinh_bep`;
CREATE TABLE IF NOT EXISTS `v_man_hinh_bep` (
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_mon_ban_chay`
-- (See below for the actual view)
--
DROP VIEW IF EXISTS `v_mon_ban_chay`;
CREATE TABLE IF NOT EXISTS `v_mon_ban_chay` (
`danh_muc` varchar(100)
,`doanh_thu` decimal(39,2)
,`id` int unsigned
,`so_luong_ban` decimal(27,0)
,`ten_mon` varchar(150)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_nguyen_lieu_sap_het`
-- (See below for the actual view)
--
DROP VIEW IF EXISTS `v_nguyen_lieu_sap_het`;
CREATE TABLE IF NOT EXISTS `v_nguyen_lieu_sap_het` (
`don_vi` varchar(20)
,`id` int unsigned
,`so_luong_ton` decimal(12,3)
,`ten` varchar(150)
,`ton_toi_thieu` decimal(12,3)
);

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_tong_tien_don`
-- (See below for the actual view)
--
DROP VIEW IF EXISTS `v_tong_tien_don`;
CREATE TABLE IF NOT EXISTS `v_tong_tien_don` (
`ban_id` int unsigned
,`don_goi_mon_id` int unsigned
,`ma_don` varchar(30)
,`tam_tinh` decimal(39,2)
);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `mon_an`
--
ALTER TABLE `mon_an` ADD FULLTEXT KEY `ft_mon_ten` (`ten`);

-- --------------------------------------------------------

--
-- Structure for view `v_doanh_thu_ngay`
--
DROP TABLE IF EXISTS `v_doanh_thu_ngay`;

DROP VIEW IF EXISTS `v_doanh_thu_ngay`;
CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_doanh_thu_ngay`  AS SELECT cast(`hoa_don`.`ngay_lap` as date) AS `ngay`, count(0) AS `so_hoa_don`, sum(`hoa_don`.`tam_tinh`) AS `tong_tien_hang`, sum(`hoa_don`.`tien_giam`) AS `tong_giam_gia`, sum(`hoa_don`.`tien_thue`) AS `tong_thue`, sum(coalesce(`hoa_don`.`tien_phu_thu`,0)) AS `tong_phu_thu`, sum(`hoa_don`.`tong_tien`) AS `doanh_thu` FROM `hoa_don` WHERE (`hoa_don`.`trang_thai` = 'da_thanh_toan') GROUP BY cast(`hoa_don`.`ngay_lap` as date) ;

-- --------------------------------------------------------

--
-- Structure for view `v_doanh_thu_thang`
--
DROP TABLE IF EXISTS `v_doanh_thu_thang`;

DROP VIEW IF EXISTS `v_doanh_thu_thang`;
CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_doanh_thu_thang`  AS SELECT date_format(`hoa_don`.`ngay_lap`,'%Y-%m') AS `thang`, count(0) AS `so_hoa_don`, sum(`hoa_don`.`tong_tien`) AS `doanh_thu` FROM `hoa_don` WHERE (`hoa_don`.`trang_thai` = 'da_thanh_toan') GROUP BY date_format(`hoa_don`.`ngay_lap`,'%Y-%m') ;

-- --------------------------------------------------------

--
-- Structure for view `v_man_hinh_bep`
--
DROP TABLE IF EXISTS `v_man_hinh_bep`;

DROP VIEW IF EXISTS `v_man_hinh_bep`;
CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_man_hinh_bep`  AS SELECT `ct`.`id` AS `chi_tiet_id`, `d`.`ma_don` AS `ma_don`, `b`.`ma_ban` AS `ma_ban`, `m`.`ten` AS `ten_mon`, `ct`.`so_luong` AS `so_luong`, `ct`.`ghi_chu` AS `ghi_chu`, `ct`.`trang_thai` AS `trang_thai`, `ct`.`gio_chuyen_bep` AS `gio_chuyen_bep`, `ct`.`gio_bat_dau_che_bien` AS `gio_bat_dau_che_bien` FROM (((`chi_tiet_goi_mon` `ct` join `don_goi_mon` `d` on((`d`.`id` = `ct`.`don_goi_mon_id`))) join `ban_an` `b` on((`b`.`id` = `d`.`ban_id`))) join `mon_an` `m` on((`m`.`id` = `ct`.`mon_an_id`))) WHERE ((`ct`.`trang_thai` in ('cho_che_bien','dang_che_bien')) AND (`ct`.`gio_chuyen_bep` is not null)) ORDER BY `ct`.`gio_chuyen_bep` ASC ;

-- --------------------------------------------------------

--
-- Structure for view `v_mon_ban_chay`
--
DROP TABLE IF EXISTS `v_mon_ban_chay`;

DROP VIEW IF EXISTS `v_mon_ban_chay`;
CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_mon_ban_chay`  AS SELECT `m`.`id` AS `id`, `m`.`ten` AS `ten_mon`, `dm`.`ten` AS `danh_muc`, sum(`ct`.`so_luong`) AS `so_luong_ban`, sum((`ct`.`so_luong` * `ct`.`don_gia`)) AS `doanh_thu` FROM (((`chi_tiet_goi_mon` `ct` join `don_goi_mon` `d` on(((`d`.`id` = `ct`.`don_goi_mon_id`) and (`d`.`trang_thai` = 'da_thanh_toan')))) join `mon_an` `m` on((`m`.`id` = `ct`.`mon_an_id`))) join `danh_muc` `dm` on((`dm`.`id` = `m`.`danh_muc_id`))) WHERE (`ct`.`trang_thai` <> 'da_huy') GROUP BY `m`.`id`, `m`.`ten`, `dm`.`ten` ORDER BY `so_luong_ban` DESC ;

-- --------------------------------------------------------

--
-- Structure for view `v_nguyen_lieu_sap_het`
--
DROP TABLE IF EXISTS `v_nguyen_lieu_sap_het`;

DROP VIEW IF EXISTS `v_nguyen_lieu_sap_het`;
CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_nguyen_lieu_sap_het`  AS SELECT `nguyen_lieu`.`id` AS `id`, `nguyen_lieu`.`ten` AS `ten`, `nguyen_lieu`.`don_vi` AS `don_vi`, `nguyen_lieu`.`so_luong_ton` AS `so_luong_ton`, `nguyen_lieu`.`ton_toi_thieu` AS `ton_toi_thieu` FROM `nguyen_lieu` WHERE ((`nguyen_lieu`.`trang_thai` = 'hoat_dong') AND (`nguyen_lieu`.`so_luong_ton` <= `nguyen_lieu`.`ton_toi_thieu`)) ;

-- --------------------------------------------------------

--
-- Structure for view `v_tong_tien_don`
--
DROP TABLE IF EXISTS `v_tong_tien_don`;

DROP VIEW IF EXISTS `v_tong_tien_don`;
CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_tong_tien_don`  AS SELECT `d`.`id` AS `don_goi_mon_id`, `d`.`ma_don` AS `ma_don`, `d`.`ban_id` AS `ban_id`, sum((`ct`.`so_luong` * `ct`.`don_gia`)) AS `tam_tinh` FROM (`don_goi_mon` `d` join `chi_tiet_goi_mon` `ct` on(((`ct`.`don_goi_mon_id` = `d`.`id`) and (`ct`.`trang_thai` <> 'da_huy')))) GROUP BY `d`.`id`, `d`.`ma_don`, `d`.`ban_id` ;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `ban_an`
--
ALTER TABLE `ban_an`
  ADD CONSTRAINT `ban_an_ibfk_1` FOREIGN KEY (`khu_vuc_id`) REFERENCES `khu_vuc` (`id`);

--
-- Constraints for table `chat_da_doc`
--
ALTER TABLE `chat_da_doc`
  ADD CONSTRAINT `fk_chat_read_employee` FOREIGN KEY (`nhan_vien_id`) REFERENCES `nhan_vien` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_chat_read_message` FOREIGN KEY (`tin_nhan_id`) REFERENCES `chat_tin_nhan` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `chat_tin_nhan`
--
ALTER TABLE `chat_tin_nhan`
  ADD CONSTRAINT `fk_chat_nguoi_gui` FOREIGN KEY (`nguoi_gui_id`) REFERENCES `nhan_vien` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `chi_tiet_combo`
--
ALTER TABLE `chi_tiet_combo`
  ADD CONSTRAINT `fk_ct_combo_combo` FOREIGN KEY (`combo_id`) REFERENCES `combo` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_ct_combo_mon` FOREIGN KEY (`mon_an_id`) REFERENCES `mon_an` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `dat_ban`
--
ALTER TABLE `dat_ban`
  ADD CONSTRAINT `fk_dat_ban_ban_an` FOREIGN KEY (`ban_id`) REFERENCES `ban_an` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `hoa_don_chi_tiet`
--
ALTER TABLE `hoa_don_chi_tiet`
  ADD CONSTRAINT `fk_hdct_chi_tiet_dat_ban` FOREIGN KEY (`chi_tiet_dat_ban_id`) REFERENCES `chi_tiet_dat_ban` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_hdct_chi_tiet_goi_mon` FOREIGN KEY (`chi_tiet_goi_mon_id`) REFERENCES `chi_tiet_goi_mon` (`id`),
  ADD CONSTRAINT `fk_hdct_hoa_don` FOREIGN KEY (`hoa_don_id`) REFERENCES `hoa_don` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
