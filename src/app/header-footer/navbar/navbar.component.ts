import {
  Component,
  OnInit,
  OnDestroy,
  ElementRef,
  EventEmitter,
  Output,
  Injectable,
  HostListener,
} from '@angular/core';
import { Location } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { AuthService } from 'src/app/auth.service';
import { CookieService } from 'ngx-cookie-service';
import { Subscription, filter } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
})
export class NavbarComponent implements OnInit, OnDestroy {
  location: Location;
  isCollapsed: boolean = true;
  isUserMenuOpen: boolean = false;
  isMobileMenuOpen: boolean = false;
  private routerSub?: Subscription;

  @Output() sideNavToggle = new EventEmitter<boolean>();

  constructor(
    location: Location,
    private element: ElementRef,
    private router: Router,
    public _auth: AuthService,
    private service: CookieService,
  ) {
    this.location = location;
  }

  @HostListener('window:resize')
  onResize() {
    this.screenWidth = window.innerWidth;
    this.mobile = this.screenWidth <= 768;
    if (!this.mobile) {
      this.isMobileMenuOpen = false;
    } else {
      this.isUserMenuOpen = false;
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.element.nativeElement.contains(event.target)) {
      this.closeMenus();
    }
  }

  screenWidth: number = 0;
  token: any = '';
  full_name: any = '';
  modules: any[] = [];
  activeRoute: string = '';
  mobile: boolean = false;
  module_access: any[] = [];

  toggleUserMenu(event: Event) {
    event.stopPropagation();
    this.isUserMenuOpen = !this.isUserMenuOpen;
  }

  toggleMobileMenu(event: Event) {
    event.stopPropagation();
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMenus() {
    this.isUserMenuOpen = false;
    this.isMobileMenuOpen = false;
  }

  set_username(item: any, token: any) {
    this.full_name = item;
    this.token = token;
  }

  logout() {
    this.closeMenus();
    this.service.deleteAll();
    localStorage.clear();
    sessionStorage.clear();
    this.token = '';
    this.full_name = '';
    this.resetBaseModules();
    this.router.navigate(['/login']);
  }

  private resetBaseModules() {
    this.modules = [
      {
        module_id: '',
        routeLink: '/home',
        icon: 'fa fa-house',
        module_name: 'Home',
      },
      {
        module_id: '',
        routeLink: '/gallery',
        icon: 'fa-solid fa-image',
        module_name: 'Gallery',
      },
      {
        module_id: '',
        routeLink: '/calendar',
        icon: 'fa-solid fa-calendar',
        module_name: 'Events',
      },
      {
        module_id: '',
        routeLink: '/about',
        icon: 'fa fa-address-card',
        module_name: 'About',
      },
    ];
  }

  get_modules() {
    const body = {
      token: this.service.get('token'),
    };
    this.module_access = [];
    this._auth.get_module_access(body).subscribe((res: any) => {
      if (res.status == 'success') {
        this.resetBaseModules();
        this.module_access = res.data || [];
        this.module_access.forEach((element) => {
          this.modules.push({
            routeLink: element.path,
            module_name: element.module_name,
          });
        });
      }
    });
  }

  private setActiveRoute(url: string) {
    const clean = (url || '').split('?')[0].split('#')[0];
    this.activeRoute = clean.split('/')[1] || 'home';
  }

  ngOnInit() {
    this.screenWidth = window.innerWidth;
    this.mobile = this.screenWidth <= 768;
    this.token = this.service.get('token') || '';
    this.full_name = this.service.get('full_name') || '';
    this.resetBaseModules();

    if (this.token) {
      this.get_modules();
    }

    this.setActiveRoute(this.router.url);
    this.routerSub?.unsubscribe();
    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.setActiveRoute(event.urlAfterRedirects);
        this.closeMenus();
      });
  }

  ngOnDestroy() {
    this.routerSub?.unsubscribe();
  }
}
