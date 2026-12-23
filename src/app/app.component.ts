import { Component, OnInit } from '@angular/core';
import { AuthService } from './auth.service';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
interface SideNavToggle {
  screenWidth: number;
  collapsed: boolean;
}
import { filter } from 'rxjs';
@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  title = 'admin';
  isSideNavCollapsed = false;
  screenWidth = 0;
  path: any;
  collasped = false;
  sideNavStatus: boolean = false;
  onToggleSideNav(data: SideNavToggle) {
    this.screenWidth = data.screenWidth;
    this.collasped = data.collapsed;
  }
  getBodyClass(): string {
    let styleClass = '';
    if (this.collasped && this.screenWidth > 768) {
      styleClass = 'body-trimmed';
    } else if (
      this.collasped &&
      this.screenWidth < 768 &&
      this.screenWidth > 0
    ) {
      styleClass = 'body-md-screen';
    }
    return styleClass;
  }
  constructor(public _auth: AuthService,private router: Router, private activatedRoute: ActivatedRoute) {}
  activeComponent: any;
  url: string = '';
  login_page: boolean = false;

  private updateLoginState(currentUrl: string) {
    const cleanUrl = (currentUrl || '').split('?')[0].split('#')[0];
    this.login_page = cleanUrl === '/login' || cleanUrl.startsWith('/login/');
  }

  ngOnInit(): void {
    this.updateLoginState(this.router.url);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateLoginState(event.urlAfterRedirects);
      });
  }
}
