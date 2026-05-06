import { useRef, useState } from "react";
import { submitDonation } from "../api/client";
import { formatBytes } from "../utils";

const validBillExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

export function DonatePage() {
  const billInputRef = useRef<HTMLInputElement | null>(null);
  const [message, setMessage] = useState("");
  const [bill, setBill] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "result" | "error">("idle");
  const [resultMessage, setResultMessage] = useState("");
  const [error, setError] = useState("");

  function showError(messageText: string) {
    setError(messageText || "Bill chưa gửi được");
    setStatus("error");
  }

  function selectBill(file: File | null) {
    if (!file) return;
    const ext = `.${file.name.split(".").pop()?.toLowerCase() || ""}`;
    if (!validBillExtensions.has(ext)) {
      showError(`Bill chỉ hỗ trợ: ${Array.from(validBillExtensions).join(", ")}`);
      if (billInputRef.current) billInputRef.current.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showError("Ảnh bill tối đa 5 MB nha sếp");
      if (billInputRef.current) billInputRef.current.value = "";
      return;
    }
    setBill(file);
  }

  function clearBill() {
    setBill(null);
    if (billInputRef.current) billInputRef.current.value = "";
  }

  async function submit() {
    const formData = new FormData();
    formData.append("message", message.trim());
    if (bill) formData.append("bill", bill);

    setStatus("loading");
    try {
      const data = await submitDonation(formData);
      setResultMessage(data.message || "AD đã nhận tín hiệu yêu thương!");
      setMessage("");
      clearBill();
      setStatus("result");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Không gửi được bill");
    }
  }

  return (
    <div className="tab-panel" id="panel-donate">
      <div className="two-col-layout donate-layout">
        <div className="col-input">
          <div className="card-elevated donate-card">
            <div className="donate-hero-mini">
              <span className="donate-kicker">Daddy mode</span>
              <h2 className="panel-title">Cúng dường cho server đỡ gồng</h2>
              <p className="placeholder-sub">Nếu web hữu ích, sếp có thể gửi chút năng lượng để AD nuôi server tiếp tục rặn chữ.</p>
            </div>
            <div className="vietqr-card">
              <div className="vietqr-box"><img className="vietqr-image" src="/static/images/qrcuatoi-cropped.jpg" alt="QR cúng dường Vietcombank" /></div>
              <div className="bank-info">
                <p className="bank-label">STK</p><p className="bank-value">7918254966</p>
                <p className="bank-label">BANK</p><p className="bank-value">Vietcombank</p>
                <p className="bank-label">Chủ tài khoản</p><p className="bank-value">Quốc Nguyễn Đức</p>
              </div>
            </div>
            <div className="form-field form-field--full">
              <label className="form-label" htmlFor="donate-message">Lời nhắn nhủ đến sếp...</label>
              <textarea className="input-textarea donate-textarea" id="donate-message" placeholder="Ví dụ: Web ngon quá, chúc AD mạnh khỏe..." rows={4} value={message} onChange={(event) => setMessage(event.target.value)} />
            </div>
            <div className="donate-upload" onClick={() => billInputRef.current?.click()}>
              <input ref={billInputRef} type="file" className="file-input-hidden" accept=".jpg,.jpeg,.png,.webp" onChange={(event) => selectBill(event.target.files?.[0] || null)} />
              {!bill && <div className="dropzone-content"><div className="dropzone-icon">🧾</div><p className="dropzone-title">Tải ảnh bill</p><p className="dropzone-formats">JPG, PNG, WebP · tối đa 5MB</p></div>}
              {bill && <div className="file-selected"><div className="file-selected-icon">🧾</div><div className="file-selected-info"><p className="file-selected-name">{bill.name}</p><p className="file-selected-size">{formatBytes(bill.size)}</p></div><button className="btn-icon" type="button" title="Xóa bill" onClick={(event) => { event.stopPropagation(); clearBill(); }}>✕</button></div>}
            </div>
            <button className="btn-primary btn-full" type="button" disabled={status === "loading"} onClick={submit}>💖 Xác nhận cúng dường</button>
          </div>
        </div>
        <div className="col-output">
          <div className="card-elevated" id="donate-output-card">
            <h2 className="panel-title">Vinh danh những vị thần cúng dường</h2>
            <div className="donor-podium">
              <div className="donor-podium-card rank-2"><span className="rank-label">Rank 2</span><strong>Trung Luong</strong><span className="amount-badge">200,000 đ</span></div>
              <div className="donor-podium-card rank-1"><span className="rank-label">Rank 1 · KING</span><strong>Emery</strong><span className="amount-badge">500,000 đ</span></div>
              <div className="donor-podium-card rank-3"><span className="rank-label">Rank 3</span><strong>Thanh Phung Phan</strong><span className="amount-badge">100,000 đ</span></div>
            </div>
            {status === "loading" && <div className="loading-state"><div className="loading-spinner" /><p className="loading-text">Đang gửi bill cho AD...</p><p className="loading-sub">Chờ xíu nha sếp, server đang nhận tín hiệu yêu thương.</p></div>}
            {status === "result" && <div className="result-state"><h3 className="result-title">✅ Cảm ơn sếp, bill đã bay về AD!</h3><p className="placeholder-sub">{resultMessage}</p></div>}
            {status === "error" && <div className="error-state"><div className="error-icon">⚠️</div><p className="error-msg">{error}</p><button className="btn-secondary" type="button" onClick={() => setStatus("idle")}>Đóng drama</button></div>}
            <div className="donor-list">
              <h3 className="result-title">Danh sách nối tiếp</h3>
              <div className="donor-row"><span>Hạng 4</span><strong>Thuan Nguyenkhac</strong><em>5/5/2026</em><b>+100,000đ</b></div>
              <div className="donor-row"><span>Hạng 5</span><strong>Luu Binh</strong><em>4/5/2026</em><b>+100,000đ</b></div>
              <div className="donor-row"><span>Hạng 6</span><strong>Nam Tran</strong><em>4/5/2026 · Donate</em><b>+100,000đ</b></div>
              <div className="donor-row"><span>Hạng 7</span><strong>Khánh Huỳnh Văn</strong><em>Cảm ơn team, chúc team nhiều sức khỏe</em><b>+100,000đ</b></div>
              <div className="donor-row"><span>Hạng 8</span><strong>Hạ Du (hadidu)</strong><em>Giọng hay quá sếp, mong sớm ra bản thương mại</em><b>+100,000đ</b></div>
              <div className="donor-row"><span>Hạng 9</span><strong>Điềm Nguyễn</strong><em>cố lên các sếp</em><b>+100,000đ</b></div>
              <div className="donor-row"><span>Hạng 10</span><strong>Minh Đặng</strong><em>1/5/2026</em><b>+100,000đ</b></div>
              <div className="donor-row"><span>Hạng 11</span><strong>Nguyễn Thành Long</strong><em>Chúc chú Nam nghỉ lễ vui vẻ</em><b>+100,000đ</b></div>
              <div className="donor-row"><span>Hạng 12</span><strong>Sáng Nguyễn Văn</strong><em>Up mãi cái bill toàn lỗi</em><b>+50,000đ</b></div>
              <div className="donor-row"><span>Hạng 13</span><strong>Đức Mai</strong><em>Góp tý gió nhỏ cho sếp ^^</em><b>+50,000đ</b></div>
              <div className="donor-row"><span>Hạng 14</span><strong>Autumn</strong><em>Lil Autumn</em><b>+20,000đ</b></div>
              <div className="donor-row"><span>Hạng 15</span><strong>Tân Vũ Văn</strong><em>của ít lòng vòng nhé ae</em><b>+10,000đ</b></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
