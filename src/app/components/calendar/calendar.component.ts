import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { AuthService } from 'src/app/auth.service';
import { CookieService } from 'ngx-cookie-service';
import { Calendar } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-calendar',
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.css'],
})
export class CalendarComponent implements OnInit, OnDestroy {
  @ViewChild('calendar', { static: true }) calendar!: ElementRef<any>;

  calendarOptions: any;
  program_data: any[] = [];
  private calendarInstance?: Calendar;

  constructor(
    private _auth: AuthService,
    private service: CookieService,
    private datepipe: DatePipe
  ) {}
  base_url: any = 'https://api.bcmmovement.in';

  ngOnInit(): void {
    const calendarEl = this.calendar.nativeElement;
    const baseUrl = this.base_url;

    this._auth.get_events({}).subscribe((res: any) => {
      if (res.status === 'success') {
        this.program_data = res.data || [];
        const value: any[] = [];

        this.program_data.forEach((item: any) => {
          const endDate = item.event_end_date
            ? this.datepipe.transform(item.event_end_date, 'yyyy-MM-dd')
            : null;
          value.push({
            title: item.event_name || '',
            start: this.datepipe.transform(item.event_start_date, 'yyyy-MM-dd'),
            end: endDate ? `${endDate}T23:59:59` : undefined,
            description: item.detail || '',
            image_url: item.image || '',
          });
        });

        this.calendarInstance = new Calendar(calendarEl, {
          plugins: [dayGridPlugin],
          initialView: 'dayGridMonth',
          headerToolbar: {
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,dayGridWeek',
          },
          eventTimeFormat: {
            hour: '2-digit',
            minute: '2-digit',
            meridiem: false,
            hour12: false,
          },
          events: value,

          eventContent: function (arg) {
            const eventContent = document.createElement('div');

            const eventTitle = document.createElement('div');
            const strong = document.createElement('strong');
            strong.textContent = arg.event.title;
            eventTitle.appendChild(strong);
            eventContent.appendChild(eventTitle);

            const eventDetails = document.createElement('div');
            eventDetails.classList.add('calendar-event-details');

            const desc = arg.event.extendedProps['description'];
            if (desc) {
              const descEl = document.createElement('div');
              descEl.textContent = desc;
              eventDetails.appendChild(descEl);
            }

            const imgPath = arg.event.extendedProps['image_url'];
            if (imgPath) {
              const img = document.createElement('img');
              img.src = baseUrl + imgPath;
              img.alt = arg.event.title;
              img.classList.add('calendar-event-image');
              eventDetails.appendChild(img);
            }

            eventContent.appendChild(eventDetails);

            eventContent.addEventListener('mouseenter', function () {
              eventDetails.classList.add('show');
            });
            eventContent.addEventListener('mouseleave', function () {
              eventDetails.classList.remove('show');
            });

            return { domNodes: [eventContent] };
          },
        });

        this.calendarInstance.render();
      }
    });
  }

  ngOnDestroy(): void {
    this.calendarInstance?.destroy();
  }
}
