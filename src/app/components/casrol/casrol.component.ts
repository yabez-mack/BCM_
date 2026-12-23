import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { AuthService } from 'src/app/auth.service';

@Component({
  selector: 'app-casrol',
  templateUrl: './casrol.component.html',
  styleUrls: ['./casrol.component.css']
})
export class CasrolComponent implements OnInit, OnDestroy {

  constructor(private _auth: AuthService) {}

  images: any[] = [];
  loopImages: any[] = [];

  currentIndex = 1;

  // Drag
  startX = 0;
  currentTranslate = 0;
  prevTranslate = 0;
  isDragging = false;

  // Auto scroll & timers
  autoScrollInterval: any = null;
  private transitionTimeout: any = null;
  private reloadTimeout: any = null;
  private destroyed = false;
  isHovered = false;

  base_url: any = 'https://api.bcmmovement.in';

  @HostListener('window:resize')
  onResize() {
    if (this.images.length > 0) {
      this.setPositionByIndex();
    }
  }

  ngOnInit(): void {
    const val = sessionStorage.getItem('casrol');

    if (!val) {
      this.loadImages();
    } else {
      try {
        const parsed = JSON.parse(val);
        this.images = Array.isArray(parsed) ? parsed : [];
        this.prepareLoop();
      } catch {
        this.images = [];
      }
      this.reloadTimeout = setTimeout(() => {
        if (!this.destroyed) this.loadImages();
      }, 2000);
    }

    this.startAutoScroll();
  }

  // ---------------- API ----------------

  loadImages() {
    this._auth.dashboard_images({}).subscribe((res: any) => {
      if (this.destroyed) return;
      if (res.status === 'success') {
        this.images = (res.data || []).filter((a: any) => a.status == 1 && a.type == 1);
        sessionStorage.setItem('casrol', JSON.stringify(this.images));
        this.prepareLoop();
      }
    });
  }

  prepareLoop() {
    if (this.images.length > 0) {
      this.currentIndex = 1;
      this.loopImages = [
        this.images[this.images.length - 1],
        ...this.images,
        this.images[0]
      ];

      setTimeout(() => {
        if (!this.destroyed) this.setPositionByIndex();
      }, 0);
    } else {
      this.loopImages = [];
    }
  }

  // ---------------- DRAG ----------------

  onDragStart(event: any) {
    if (this.images.length === 0) return;
    this.isDragging = true;
    this.clearAutoScroll();

    this.startX = this.getPositionX(event);
    document.querySelector('.carousel-wrapper1')?.classList.add('no-transition');
  }

  onDragMove(event: any) {
    if (!this.isDragging) return;

    const currentX = this.getPositionX(event);
    const diff = currentX - this.startX;

    this.currentTranslate = this.prevTranslate + diff;
  }

  onDragEnd() {
    if (!this.isDragging) return;

    this.isDragging = false;
    document.querySelector('.carousel-wrapper1')?.classList.remove('no-transition');

    const movedBy = this.currentTranslate - this.prevTranslate;

    if (movedBy < -100) this.currentIndex++;
    if (movedBy > 100) this.currentIndex--;

    this.setPositionByIndex();
  }

  getPositionX(event: any): number {
    if (event.type.includes('mouse')) {
      return event.pageX;
    }
    return event.touches?.[0]?.clientX ?? event.changedTouches?.[0]?.clientX ?? 0;
  }

  // ---------------- POSITION ----------------

  setPositionByIndex() {
    if (this.images.length === 0 || this.destroyed) return;

    const wrapper = document.querySelector('.carousel-wrapper1') as HTMLElement | null;
    const container = document.querySelector('.carousel-container1') as HTMLElement | null;
    if (!wrapper || !container) return;

    // Clamp index so rapid clicks never slide off the track
    if (this.currentIndex < 0) this.currentIndex = 0;
    if (this.currentIndex > this.images.length + 1) {
      this.currentIndex = this.images.length + 1;
    }

    const width = container.clientWidth || 1;
    this.currentTranslate = this.currentIndex * -width;
    this.prevTranslate = this.currentTranslate;

    this.clearAutoScroll();
    if (this.transitionTimeout) {
      clearTimeout(this.transitionTimeout);
    }

    this.transitionTimeout = setTimeout(() => {
      if (this.destroyed) return;
      const w = document.querySelector('.carousel-wrapper1') as HTMLElement | null;
      const c = document.querySelector('.carousel-container1') as HTMLElement | null;
      if (!w || !c) return;
      const curWidth = c.clientWidth || 1;

      if (this.currentIndex === this.images.length + 1) {
        w.classList.add('no-transition');
        this.currentIndex = 1;
        this.currentTranslate = this.currentIndex * -curWidth;
        this.prevTranslate = this.currentTranslate;
        w.style.transform = `translateX(${this.currentTranslate}px)`;

        setTimeout(() => {
          w.classList.remove('no-transition');
        }, 50);
      }

      if (this.currentIndex === 0) {
        w.classList.add('no-transition');
        this.currentIndex = this.images.length;
        this.currentTranslate = this.currentIndex * -curWidth;
        this.prevTranslate = this.currentTranslate;
        w.style.transform = `translateX(${this.currentTranslate}px)`;

        setTimeout(() => {
          w.classList.remove('no-transition');
        }, 50);
      }

      if (!this.isHovered && !this.isDragging && !this.destroyed) {
        this.startAutoScroll();
      }
    }, 450);
  }

  // ---------------- AUTO SCROLL ----------------

  startAutoScroll() {
    this.clearAutoScroll();
    if (this.destroyed) return;

    this.autoScrollInterval = setInterval(() => {
      if (!this.isHovered && !this.isDragging && this.images.length > 1) {
        this.currentIndex++;
        this.setPositionByIndex();
      }
    }, 5000);
  }

  clearAutoScroll() {
    if (this.autoScrollInterval) {
      clearInterval(this.autoScrollInterval);
      this.autoScrollInterval = null;
    }
  }

  pause() {
    this.isHovered = true;
    this.clearAutoScroll();
  }

  resume() {
    this.isHovered = false;
    this.startAutoScroll();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.clearAutoScroll();
    if (this.transitionTimeout) {
      clearTimeout(this.transitionTimeout);
      this.transitionTimeout = null;
    }
    if (this.reloadTimeout) {
      clearTimeout(this.reloadTimeout);
      this.reloadTimeout = null;
    }
  }
}