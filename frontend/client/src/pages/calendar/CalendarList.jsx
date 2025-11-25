// src/pages/calendar/CalendarList.jsx
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import "./CalendarList.css";

// 알람 관련 import 추가
import { useEventReminder } from "../../hooks/useEventReminder";
import ReminderPopup from "../../components/calendar/ReminderPopup";

function CalendarList() {
  const [events, setEvents] = useState([]);
  const [loginAccountId, setLoginAccountId] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const focusDate = searchParams.get("date") || undefined;

  // 알람 Hook 적용
  const { reminderPopup, closeReminderPopup, permissionGranted } = 
    useEventReminder(loginAccountId);

  // 로그인 확인
  useEffect(() => {
    const id = localStorage.getItem("planitUserId");
    if (!id) {
      alert("로그인 후 사용 가능한 메뉴입니다.");
      navigate("/account/login");
      return;
    }
    setLoginAccountId(id);
  }, [navigate]);

  // 브라우저 알림 권한 안내 (선택사항)
  useEffect(() => {
    if (loginAccountId && !permissionGranted && 'Notification' in window) {
      if (Notification.permission === 'default') {
        console.log('💡 브라우저 알림을 허용하면 일정 알림을 받을 수 있습니다.');
      }
    }
  }, [loginAccountId, permissionGranted]);

  // 일정 조회
  const fetchEvents = async (accountId) => {
    try {
      const res = await fetch(
        `http://localhost:8080/eventList?accountId=${encodeURIComponent(accountId)}`
      );
      const data = await res.json();

      if (data.rt === "OK" && Array.isArray(data.items)) {
        const calendarEvents = data.items.map((item) => ({
          id: String(item.eventNo),
          title: item.title,
          start: item.scheduleStart,
          end: item.scheduleEnd,
          allDay:
            typeof item.scheduleStart === "string" &&
            !item.scheduleStart.includes("T"),
          extendedProps: {
            content: item.content,
            reminder: item.reminder,
            importance: item.importance,
          },
        }));
        setEvents(calendarEvents);
      }
    } catch (err) {
      console.error("Event fetch error:", err);
    }
  };

  useEffect(() => {
    if (!loginAccountId) return;
    fetchEvents(loginAccountId);
  }, [loginAccountId]);

  // 날짜 클릭 → 일정 작성
  const handleDateClick = (info) => {
    navigate(`/calendar/write?date=${info.dateStr}`);
  };

  // 일정 클릭 → 상세 보기
  const handleEventClick = (info) => {
    const startStr = info.event.startStr;
    navigate(
      `/calendar/view?eventNo=${info.event.id}&date=${encodeURIComponent(startStr)}`
    );
  };

  return (
    <>
      <div className="calendar-wrapper">
        <FullCalendar
          key={focusDate || "default"}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          initialDate={focusDate}
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay",
          }}
          events={events}
          dateClick={handleDateClick}
          eventClick={handleEventClick}
          height="100%"

          dayMaxEvents={2}
          moreLinkClick="popover"
          fixedWeekCount={false}
          stickyHeaderDates={false}

          locale="ko"
          buttonText={{
            today: "오늘",
            month: "월",
            week: "주",
            day: "일",
          }}
        />
      </div>

      {/* 알람 팝업 */}
      {reminderPopup && (
        <ReminderPopup 
          reminder={reminderPopup} 
          onClose={closeReminderPopup} 
        />
      )}
    </>
  );
}

export default CalendarList;