// src/components/calendar/ReminderPopup.jsx
import { useNavigate } from 'react-router-dom';
import './ReminderPopup.css';

function ReminderPopup({ reminder, onClose }) {
  const navigate = useNavigate();

  if (!reminder) return null;

  const handleViewDetail = () => {
    onClose();
    navigate(`/calendar/view?eventNo=${reminder.eventNo}`);
  };

  const formatTime = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString('ko-KR', {
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="reminder-overlay" onClick={onClose}>
      <div className="reminder-popup" onClick={(e) => e.stopPropagation()}>
        <div className="reminder-header">
          <div className="reminder-icon">🔔</div>
          <h3>일정 알림</h3>
          <button className="reminder-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="reminder-body">
          <div className="reminder-time-badge">
            {reminder.reminderMinutes}분 후 시작
          </div>
          
          <h4 className="reminder-title">{reminder.title}</h4>
          
          <div className="reminder-datetime">
            📅 {formatTime(reminder.scheduleStart)}
          </div>

          {reminder.content && (
            <div className="reminder-content">
              {reminder.content}
            </div>
          )}
        </div>

        <div className="reminder-footer">
          <button className="reminder-btn-secondary" onClick={onClose}>
            확인
          </button>
          <button className="reminder-btn-primary" onClick={handleViewDetail}>
            상세보기
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReminderPopup;