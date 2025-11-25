// src/layouts/sidebar/Sidebar.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Sidebar.css";

const MiniCalendar = ({ onDateClick }) => {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth()); // 0~11

  const firstDay = new Date(currentYear, currentMonth, 1);
  const lastDay = new Date(currentYear, currentMonth + 1, 0);
  const startWeekDay = firstDay.getDay(); // 0:일 ~ 6:토
  const daysInMonth = lastDay.getDate();

  const handlePrevMonth = () => {
    setCurrentMonth((prev) => {
      if (prev === 0) {
        setCurrentYear((y) => y - 1);
        return 11;
      }
      return prev - 1;
    });
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) => {
      if (prev === 11) {
        setCurrentYear((y) => y + 1);
        return 0;
      }
      return prev + 1;
    });
  };

  // 셀 데이터 생성
  const cells = [];
  for (let i = 0; i < startWeekDay; i++) {
    cells.push(null); // 앞쪽 공백
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(d);
  }

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  const monthLabel = `${currentYear}.${String(currentMonth + 1).padStart(
    2,
    "0"
  )}`;

  const isToday = (day) => {
    return (
      day &&
      currentYear === today.getFullYear() &&
      currentMonth === today.getMonth() &&
      day === today.getDate()
    );
  };

  // YYYY-MM-DD 문자열로 변환
  const formatDate = (day) => {
    const month = String(currentMonth + 1).padStart(2, "0");
    const date = String(day).padStart(2, "0");
    return `${currentYear}-${month}-${date}`;
  };

  return (
    <div className="mini-calendar">
      {/* 상단 월/이전/다음 */}
      <div className="mini-calendar-header">
        <button
          type="button"
          className="mini-cal-nav-btn"
          onClick={handlePrevMonth}
        >
          ◀
        </button>
        <span className="mini-cal-month-label">{monthLabel}</span>
        <button
          type="button"
          className="mini-cal-nav-btn"
          onClick={handleNextMonth}
        >
          ▶
        </button>
      </div>

      {/* 요일 + 날짜 */}
      <table className="mini-cal-table">
        <thead>
          <tr>
            <th>일</th>
            <th>월</th>
            <th>화</th>
            <th>수</th>
            <th>목</th>
            <th>금</th>
            <th>토</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, wIdx) => (
            <tr key={wIdx}>
              {week.map((day, dIdx) => (
                <td key={dIdx}>
                  {day && (
                    <span
                      className={
                        "mini-cal-day" + (isToday(day) ? " today" : "")
                      }
                      onClick={() =>
                        onDateClick && onDateClick(formatDate(day))
                      }
                    >
                      {day}
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const Sidebar = () => {
  const navigate = useNavigate();

  const handleAddEvent = () => {
    // + 일정 등록 → 작성 폼
    navigate("/calendar/write");
  };

  const handleDateClick = (dateStr) => {
    // 🔥 미니 캘린더에서 날짜 클릭 → 그 날짜 기준 메인 캘린더로 이동
    navigate(`/calendar/list?date=${dateStr}`);
  };

  return (
    <aside className="side-panel">
      <button
        type="button"
        className="add-event-btn"
        onClick={handleAddEvent}
      >
        + 일정 등록
      </button>

      <MiniCalendar onDateClick={handleDateClick} />
    </aside>
  );
};

export default Sidebar;
