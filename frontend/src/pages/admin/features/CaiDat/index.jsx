
import { useCallback, useEffect, useState } from "react";

import Header from "./GiaoDien/Header";
import Sidebar from "./GiaoDien/Sidebar";
import ThongBao from "./GiaoDien/ThongBao";

import ThongTinNhaHang from "./ThongTinNhaHang";
import ThueThanhToan from "./ThueThanhToan";
import QuyDinhDatBan from "./QuyDinhDatBan";
import CaiDatThongBao from "./CaiDatThongBao";
import DoiMatKhau from "./DoiMatKhau";
import NhatKyHeThong from "./NhatKyHeThong";
import SaoLuuDuLieu from "./SaoLuuDuLieu";

import { apiRequest } from "./DungChung/caiDatApi";

import {
  defaultRestaurant,
  defaultBooking,
  defaultPayment,
} from "./DungChung/caiDatConstants";

import { layLoi } from "./DungChung/caiDatHelpers";

export default function CaiDat() {
  // ==========================================
  // STATE
  // ==========================================

  const [activeTab, setActiveTab] = useState("nha-hang");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const [restaurant, setRestaurant] = useState(defaultRestaurant);
  const [booking, setBooking] = useState(defaultBooking);
  const [payment, setPayment] = useState(defaultPayment);

  const [taxes, setTaxes] = useState([]);
  const [activeTax, setActiveTax] = useState(null);

  const [notifications, setNotifications] = useState([]);

  // ==========================================
  // THÔNG BÁO
  // ==========================================

  const showMessage = useCallback((text, type = "success") => {
    setMessage({ text, type });
  }, []);

  // ==========================================
  // CẬP NHẬT STATE
  // ==========================================

  const updateRestaurant = useCallback((key, value) => {
    setRestaurant((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const updateBooking = useCallback((key, value) => {
    setBooking((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const updatePayment = useCallback((key, value) => {
    setPayment((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  // ==========================================
  // TẢI DỮ LIỆU CÀI ĐẶT
  // ==========================================

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);

      const response = await apiRequest("");
      const settings = response?.settings || {};

      // Thông tin nhà hàng
      setRestaurant({
        ...defaultRestaurant,
        ...(settings.nha_hang || {}),
      });

      // Quy định đặt bàn
      setBooking({
        ...defaultBooking,
        ...(settings.dat_ban || {}),
      });

      // Cấu hình thanh toán
      setPayment({
        ...defaultPayment,
        ...(settings.thanh_toan || {}),
      });

      // Danh sách thuế
      const danhSachThue = Array.isArray(response?.taxes)
        ? response.taxes
        : [];

      setTaxes(danhSachThue);

      // Lấy mức thuế đang áp dụng
      const thueDangApDung =
        danhSachThue.find(
          (tax) => Number(tax.dang_ap_dung) === 1
        ) || null;

      setActiveTax(thueDangApDung);

      // Cấu hình thông báo
      setNotifications(
        Array.isArray(response?.notifications)
          ? response.notifications
          : []
      );
    } catch (error) {
      console.error("Lỗi tải cài đặt:", error);
      showMessage(layLoi(error), "error");
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // ==========================================
  // HÀM LƯU CÀI ĐẶT
  // ==========================================

  const saveSettings = async (nhom, duLieu, successText) => {
    try {
      setSaving(true);

      await apiRequest("", {
        method: "PUT",
        body: JSON.stringify({
          nhom,
          duLieu,
        }),
      });

      showMessage(successText, "success");

      await loadSettings();
    } catch (error) {
      console.error("Lỗi lưu cài đặt:", error);
      showMessage(layLoi(error), "error");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LƯU THÔNG TIN NHÀ HÀNG
  // ==========================================

  const handleSaveRestaurant = async (event) => {
    event.preventDefault();

    await saveSettings(
      "nha_hang",
      restaurant,
      "Cập nhật thông tin nhà hàng thành công."
    );
  };

  // ==========================================
  // LƯU QUY ĐỊNH ĐẶT BÀN
  // ==========================================

  const handleSaveBooking = async (event) => {
    event.preventDefault();

    await saveSettings(
      "dat_ban",
      booking,
      "Cập nhật quy định đặt bàn thành công."
    );
  };

  // ==========================================
  // LƯU CẤU HÌNH THANH TOÁN
  // ==========================================

  const handleSavePayment = async (event) => {
    event.preventDefault();

    await saveSettings(
      "thanh_toan",
      payment,
      "Cập nhật cấu hình thanh toán thành công."
    );
  };

  // ==========================================
  // LƯU THUẾ
  // ==========================================

  const handleSaveTax = async (event, taxForm) => {
    event.preventDefault();

    await saveSettingsTax(
      taxForm,
      "Cập nhật cấu hình thuế thành công."
    );
  };

  // ==========================================
  // LƯU THUẾ RIÊNG
  // ==========================================

  const saveSettingsTax = async (taxForm, successText) => {
    try {
      setSaving(true);

      await apiRequest("/thue", {
        method: "PUT",
        body: JSON.stringify(taxForm),
      });

      showMessage(successText, "success");

      // Tải lại danh sách thuế và activeTax
      await loadSettings();
    } catch (error) {
      console.error("Lỗi lưu thuế:", error);
      showMessage(layLoi(error), "error");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#eadfce] border-t-[#8c6344]" />

          <p className="mt-4 text-sm text-[#927d6b]">
            Đang tải cài đặt...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // GIAO DIỆN
  // ==========================================

  return (
    <div className="space-y-6">
      <Header onRefresh={loadSettings} />

      <ThongBao
        message={message}
        onClose={() => setMessage(null)}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Sidebar
          activeTab={activeTab}
          onChange={setActiveTab}
        />

        <main className="min-w-0 space-y-5">
          {/* THÔNG TIN NHÀ HÀNG */}
          {activeTab === "nha-hang" && (
            <ThongTinNhaHang
              restaurant={restaurant}
              updateRestaurant={updateRestaurant}
              handleSaveRestaurant={handleSaveRestaurant}
              saving={saving}
              showMessage={showMessage}
              loadSettings={loadSettings}
            />
          )}

          {/* THUẾ VÀ THANH TOÁN */}
          {activeTab === "thue" && (
            <ThueThanhToan
              taxes={taxes}
              activeTax={activeTax}
              payment={payment}
              updatePayment={updatePayment}
              handleSavePayment={handleSavePayment}
              handleSaveTax={handleSaveTax}
              saving={saving}
            />
          )}

          {/* QUY ĐỊNH ĐẶT BÀN */}
          {activeTab === "dat-ban" && (
            <QuyDinhDatBan
              booking={booking}
              payment={payment}
              updateBooking={updateBooking}
              handleSaveBooking={handleSaveBooking}
              saving={saving}
            />
          )}

          {/* CẤU HÌNH THÔNG BÁO */}
          {activeTab === "thong-bao" && (
            <CaiDatThongBao
              notifications={notifications}
              setNotifications={setNotifications}
              showMessage={showMessage}
            />
          )}

          {/* ĐỔI MẬT KHẨU */}
          {activeTab === "mat-khau" && (
            <DoiMatKhau showMessage={showMessage} />
          )}

          {/* NHẬT KÝ HỆ THỐNG */}
          {activeTab === "nhat-ky" && (
            <NhatKyHeThong showMessage={showMessage} />
          )}

          {/* SAO LƯU DỮ LIỆU */}
          {activeTab === "sao-luu" && (
            <SaoLuuDuLieu showMessage={showMessage} />
          )}
        </main>
      </div>
    </div>
  );
}
