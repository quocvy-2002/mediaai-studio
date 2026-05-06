interface QrDropPopupProps {
  visible: boolean;
  leaving: boolean;
  onClose: () => void;
}

export function QrDropPopup({ visible, leaving, onClose }: QrDropPopupProps) {
  return (
    <div
      className={`qr-drop-overlay ${visible ? "is-visible" : "hidden"} ${leaving ? "is-leaving" : ""}`}
      aria-hidden={!visible}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={`qr-drop-card ${leaving ? "qr-drop-card--leave" : ""}`}>
        <div className="qr-rope" />
        <div className="qr-drop-content">
          <span className="donate-kicker">Ủng hộ server</span>
          <h2 className="panel-title">Nếu thấy hữu ích, nuôi server xíu nha</h2>
          <p className="placeholder-sub">Quét QR để tiếp sức cho app tiếp tục rặn chữ và clone giọng.</p>
          <img className="qr-drop-image" src="/static/images/qrcuatoi-cropped.jpg" alt="QR cúng dường Vietcombank" />
          <button className="btn-secondary btn-full" type="button" onClick={onClose}>
            Đóng popup
          </button>
        </div>
      </div>
    </div>
  );
}
