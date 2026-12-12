import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock } from "lucide-react";
import "../styles/TimePicker.css";

function splitTime(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value || "");
  if (!match) return { hour: 9, minute: 0 };
  return {
    hour: Math.min(23, Math.max(0, Number(match[1]))),
    minute: Math.min(59, Math.max(0, Number(match[2]))),
  };
}

function formatTime(value) {
  if (!value) return "";
  const { hour, minute } = splitTime(value);
  const period = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${period}`;
}

function getPickerPosition(rect) {
  const pickerWidth = 276;
  const pickerHeight = Math.min(390, window.innerHeight - 16);
  const spaceBelow = window.innerHeight - rect.bottom - 8;
  const spaceAbove = rect.top - 8;
  const placeBelow = spaceBelow >= pickerHeight || spaceBelow >= spaceAbove;
  const preferredTop = placeBelow
    ? rect.bottom + 8
    : rect.top - pickerHeight - 8;
  const maxTop = Math.max(8, window.innerHeight - pickerHeight - 8);

  return {
    top: Math.max(8, Math.min(preferredTop, maxTop)),
    left: Math.max(8, Math.min(rect.left, window.innerWidth - pickerWidth - 8)),
  };
}

export default function TimePicker({ value = "", onChange, required = false, disabled = false, min, max, className = "" }) {
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("hour");
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const { hour, minute } = splitTime(value);
  const displayHour = hour % 12 || 12;
  const period = hour >= 12 ? "PM" : "AM";

  const isAllowed = (nextHour, nextMinute) => {
    const time = `${String(nextHour).padStart(2, "0")}:${String(nextMinute).padStart(2, "0")}`;
    return (!min || time >= min) && (!max || time <= max);
  };

  const candidateForHour = (nextHour) => {
    if (nextHour < 0 || nextHour > 23) return null;
    let nextMinute = minute;
    if (min && nextHour === Number(min.slice(0, 2)) && nextMinute < Number(min.slice(3, 5))) {
      nextMinute = Number(min.slice(3, 5));
    }
    if (max && nextHour === Number(max.slice(0, 2)) && nextMinute > Number(max.slice(3, 5))) {
      nextMinute = Number(max.slice(3, 5));
    }
    return isAllowed(nextHour, nextMinute) ? { hour: nextHour, minute: nextMinute } : null;
  };

  const candidateForPeriod = (nextPeriod) => {
    const nextHour = nextPeriod === "PM" ? (displayHour % 12) + 12 : displayHour % 12;
    return candidateForHour(nextHour);
  };

  useEffect(() => {
    if (!open) return undefined;
    const reposition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (rect) setPosition(getPickerPosition(rect));
    };
    const closeOnOutsideClick = (event) => {
      if (!popoverRef.current?.contains(event.target) && !triggerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open]);

  const emitTime = (nextHour, nextMinute) => {
    if (!isAllowed(nextHour, nextMinute)) return;
    onChange(`${String(nextHour).padStart(2, "0")}:${String(nextMinute).padStart(2, "0")}`);
  };

  const openPicker = () => {
    if (disabled) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) setPosition(getPickerPosition(rect));
    setMode("hour");
    setOpen(true);
  };

  const selectHour = (nextHour) => {
    const currentPeriodHour = period === "PM" ? (nextHour % 12) + 12 : nextHour % 12;
    const candidate = candidateForHour(currentPeriodHour) ||
      candidateForHour(period === "PM" ? nextHour % 12 : (nextHour % 12) + 12);
    if (!candidate) return;
    emitTime(candidate.hour, candidate.minute);
    setMode("minute");
  };

  const selectMinute = (nextMinute) => {
    emitTime(hour, nextMinute);
  };

  const selectPeriod = (nextPeriod) => {
    const candidate = candidateForPeriod(nextPeriod);
    if (candidate) emitTime(candidate.hour, candidate.minute);
  };

  const dialValues = mode === "hour"
    ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  return (
    <div className={`time-picker ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        className="time-picker-trigger"
        onClick={openPicker}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Clock size={16} aria-hidden="true" />
        <span>{formatTime(value) || "Select time"}</span>
        {required && !value && <span className="time-picker-required" aria-hidden="true">*</span>}
      </button>
      {open && createPortal(
        <div
          ref={popoverRef}
          className="time-picker-popover"
          role="dialog"
          aria-label="Choose time"
          style={{ top: position.top, left: position.left }}
        >
          <div className="time-picker-display" aria-label={`Selected time ${formatTime(value)}`}>
            <button type="button" className={mode === "hour" ? "active" : ""} onClick={() => setMode("hour")}>
              {String(displayHour).padStart(2, "0")}
            </button>
            <span>:</span>
            <button type="button" className={mode === "minute" ? "active" : ""} onClick={() => setMode("minute")}>
              {String(minute).padStart(2, "0")}
            </button>
            <div className="time-picker-period">
              <button type="button" className={period === "AM" ? "active" : ""} onClick={() => selectPeriod("AM")} disabled={!candidateForPeriod("AM")}>AM</button>
              <button type="button" className={period === "PM" ? "active" : ""} onClick={() => selectPeriod("PM")} disabled={!candidateForPeriod("PM")}>PM</button>
            </div>
          </div>

          {min && max && <p className="time-picker-hours-hint">Daytime only: 7:00 AM–5:00 PM</p>}
          <div className="time-picker-dial" role="radiogroup" aria-label={mode === "hour" ? "Hour" : "Minute"}>
            {dialValues.map((dialValue, index) => {
              const angle = (index * 30 - 90) * (Math.PI / 180);
              const selected = mode === "hour" ? dialValue === displayHour : dialValue === minute;
              const disabledOption = mode === "hour"
                ? !candidateForHour(period === "PM" ? (dialValue % 12) + 12 : dialValue % 12) &&
                  !candidateForHour(period === "PM" ? dialValue % 12 : (dialValue % 12) + 12)
                : !isAllowed(hour, dialValue);
              return (
                <button
                  key={dialValue}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabledOption}
                  className={selected ? "selected" : ""}
                  style={{
                    left: `${50 + 39 * Math.cos(angle)}%`,
                    top: `${50 + 39 * Math.sin(angle)}%`,
                  }}
                  onClick={() => mode === "hour" ? selectHour(dialValue) : selectMinute(dialValue)}
                >
                  {String(dialValue).padStart(2, "0")}
                </button>
              );
            })}
            <div className="time-picker-dial-center" />
          </div>

          <div className="time-picker-actions">
            <button type="button" className="time-picker-clear" onClick={() => onChange("")}>Clear</button>
            <button type="button" className="time-picker-done" onClick={() => setOpen(false)}>Done</button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
