// src/hooks/useEventReminder.js
import { useEffect, useState, useCallback, useRef } from 'react';

/**
 * 일정 알람을 관리하는 커스텀 Hook
 * - 1분마다 다가오는 일정 체크
 * - 알람 시간에 도달하면 브라우저 알림 + 커스텀 팝업 표시
 * - 사용자가 확인한 알람은 localStorage에 저장하여 재표시 방지
 */
export function useEventReminder(accountId) {
  const [reminderPopup, setReminderPopup] = useState(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const intervalRef = useRef(null);
  const notifiedEventsRef = useRef(new Set()); // localStorage 대신 메모리 사용 (옵션)

  // localStorage 키
  const STORAGE_KEY = 'planit_notified_events';

  // 브라우저 알림 권한 요청
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        setPermissionGranted(true);
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then((permission) => {
          setPermissionGranted(permission === 'granted');
        });
      }
    }
  }, []);

  // 이미 알림 보낸 이벤트 확인
  const hasNotified = useCallback((eventKey) => {
    // 메모리 캐시에서 먼저 확인 (빠른 체크)
    if (notifiedEventsRef.current.has(eventKey)) {
      return true;
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return false;
      
      const notifiedEvents = JSON.parse(stored);
      
      // 저장된 알림 중 해당 이벤트 찾기
      const found = notifiedEvents.find(item => item.key === eventKey);
      if (!found) return false;
      
      // 알림 시간이 24시간 이내인 경우만 유효 (오래된 기록 자동 삭제)
      const notifiedAt = new Date(found.notifiedAt);
      const now = new Date();
      const hoursDiff = (now - notifiedAt) / (1000 * 60 * 60);
      
      const isValid = hoursDiff < 24;
      
      // 유효한 경우 메모리 캐시에도 추가
      if (isValid) {
        notifiedEventsRef.current.add(eventKey);
      }
      
      return isValid;
    } catch (err) {
      console.error('❌ localStorage 읽기 오류:', err);
      return false;
    }
  }, []);

  // 알림 보낸 이벤트 저장
  const markAsNotified = useCallback((eventKey) => {
    // 메모리 캐시에 추가
    notifiedEventsRef.current.add(eventKey);

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      let notifiedEvents = stored ? JSON.parse(stored) : [];
      
      // 중복 방지
      if (!notifiedEvents.find(item => item.key === eventKey)) {
        notifiedEvents.push({
          key: eventKey,
          notifiedAt: new Date().toISOString()
        });
        
        // 24시간 이전 기록 정리
        const now = new Date();
        notifiedEvents = notifiedEvents.filter(item => {
          const notifiedAt = new Date(item.notifiedAt);
          const hoursDiff = (now - notifiedAt) / (1000 * 60 * 60);
          return hoursDiff < 24;
        });
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(notifiedEvents));
      }
    } catch (err) {
      console.error('❌ localStorage 저장 오류:', err);
      // localStorage 실패해도 메모리 캐시는 작동하므로 문제없음
    }
  }, []);

  // 일정 체크 함수
  const checkReminders = useCallback(async () => {
    if (!accountId) return;

    try {
      const res = await fetch(
        `http://localhost:8080/eventList?accountId=${encodeURIComponent(accountId)}`
      );
      
      if (!res.ok) {
        console.error('❌ API 응답 오류:', res.status);
        return;
      }

      const data = await res.json();

      if (data.rt !== 'OK' || !Array.isArray(data.items)) return;

      const now = new Date();
      console.log('🔔 [알람 체크]', now.toLocaleTimeString(), `(일정 ${data.items.length}개)`);

      data.items.forEach((event) => {
        // 알람이 설정되지 않은 경우 스킵
        if (!event.reminder || event.reminder === 0) return;

        // 이벤트 고유 키 생성
        const eventKey = `${event.eventNo}-${event.scheduleStart}`;
        
        // 이미 알림 보낸 일정은 스킵
        if (hasNotified(eventKey)) {
          return;
        }

        // 일정 시작 시간
        const eventStart = new Date(event.scheduleStart);
        
        // 알람 시간 계산 (분 단위를 밀리초로 변환)
        const reminderTime = new Date(
          eventStart.getTime() - event.reminder * 60 * 1000
        );

        // 알람 시간이 지났고, 일정 시작 전인 경우만 알림
        if (now >= reminderTime && now < eventStart) {
          console.log('🔔 [알람 발송!]', event.title, '/', event.reminder, '분 전');
          
          // 알림 발송
          sendNotification(event);
          
          // localStorage에 저장
          markAsNotified(eventKey);
        }
      });
    } catch (err) {
      console.error('❌ 알람 체크 중 오류:', err);
    }
  }, [accountId, hasNotified, markAsNotified]);

  // 알림 발송 함수
  const sendNotification = useCallback((event) => {
    const eventStart = new Date(event.scheduleStart);
    const reminderMinutes = event.reminder;
    
    const title = `📅 ${event.title}`;
    const body = `${reminderMinutes}분 후 일정이 시작됩니다.\n${eventStart.toLocaleString('ko-KR')}`;

    // 브라우저 알림
    if (permissionGranted && typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const notification = new Notification(title, {
          body: body,
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: `event-${event.eventNo}`,
          requireInteraction: false,
          silent: false,
        });

        notification.onclick = () => {
          window.focus();
          notification.close();
        };

        // 10초 후 자동 닫기
        setTimeout(() => {
          notification.close();
        }, 10000);
      } catch (err) {
        console.error('❌ 브라우저 알림 발송 실패:', err);
      }
    }

    // 커스텀 팝업 표시
    setReminderPopup({
      eventNo: event.eventNo,
      title: event.title,
      content: event.content,
      scheduleStart: event.scheduleStart,
      reminderMinutes: reminderMinutes,
    });

    // 알람음 재생 (선택사항)
    playAlarmSound();
  }, [permissionGranted]);

  // 알람음 재생 함수 (선택사항)
  const playAlarmSound = () => {
    if (typeof window === 'undefined') return;
    
    try {
      // public/alarm.mp3 파일이 있으면 재생
      const audio = new Audio('/alarm.mp3');
      audio.volume = 0.5;
      audio.play().catch((err) => {
        // 파일이 없거나 자동 재생 차단된 경우 무시
        console.log('💡 알람음 재생 불가:', err.message);
      });
    } catch (err) {
      console.log('💡 알람음 재생 중 오류:', err.message);
    }
  };

  // 주기적으로 알람 체크 (1분마다)
  useEffect(() => {
    if (!accountId) return;

    console.log('✅ 알람 모니터링 시작:', accountId);

    // 즉시 한 번 실행
    checkReminders();

    // 1분마다 실행
    intervalRef.current = setInterval(checkReminders, 60000);

    return () => {
      if (intervalRef.current) {
        console.log('🛑 알람 모니터링 중지');
        clearInterval(intervalRef.current);
      }
    };
  }, [accountId, checkReminders]);

  // 팝업 닫기
  const closeReminderPopup = useCallback(() => {
    setReminderPopup(null);
  }, []);

  return {
    reminderPopup,
    closeReminderPopup,
    permissionGranted,
  };
}