import React, { useContext, useEffect, useState } from 'react'
import { Redirect, Route } from "react-router-dom"
import Header from '../components/Header'
import SideBar from '../components/SideBar'
import { Col, Container, Row } from 'react-bootstrap'
import { GetToken, GetUserRole } from "../services/auth/auth.service";
import { useUserPermissions } from '../chat/context/UserPermissionsContext'
import { AuthContext } from '../chat/context/AuthContext'
import { FadeLoader } from "react-spinners";
import { roles } from "../utils/constants";
import AccessDenied from "../views/error/AccessDenied";

function DashboardLayout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(true);

    const toggleSidebar = () => setSidebarOpen(prev => !prev);

    return (
        <div>
            <div className="dashboard_layout_wrapper">
                <Header url={"/dashboard"} onToggleSidebar={toggleSidebar} sidebarOpen={sidebarOpen}>
                    <SideBar />
                </Header>
                <Container fluid>
                    <Row className="flex-nowrap">
                        <aside
                            className={`d-none d-lg-block sidebar-nav sidebar-collapsible${sidebarOpen ? '' : ' sidebar-collapsed'}`}
                        >
                            <SideBar sidebarOpen={sidebarOpen} />
                        </aside>
                        <main className={`col-12 col-sm-12 col-md-12 main-content-area${sidebarOpen ? ' main-content-with-sidebar' : ' main-content-full'}`}>
                            <div className={"main_content_wrapper"}>
                                {children}
                            </div>
                        </main>
                    </Row>
                </Container>
            </div>
        </div>
    )
}
const DashboardLayoutRoute = ({ isAuth, checkModulePermission, component: Component, ...rest }) => {
    isAuth = Boolean(GetToken());
    const userRole = GetUserRole();
    const [hasPermission, setHasPermission] = useState(null)
    const { currentUser } = useContext(AuthContext);
    const { userPermissions, hasModulePermission } = useUserPermissions();

    useEffect(() => {
        const checkPermission = async () => {
            if (checkModulePermission) {
                if (userPermissions.length > 0) {
                    let moduleHasPermission = await hasModulePermission(checkModulePermission)
                    setHasPermission(typeof moduleHasPermission == 'undefined' ? false : true);
                }
            } else {
                setHasPermission(true);
            }
        };
        checkPermission();
    }, [userPermissions, checkModulePermission])
    if ((hasPermission == null) && userRole != roles.ROLE_ADMIN) {
        return (
            <div className={"EditProfileLoader"}>
                <div className={"profileCard"}>
                    <div className={"profileCardHeader"}>
                        <Row>
                            <Col xs={12} sm={8} md={7} lg={6} xl={7}>
                                <div className={"profileDetails"}>
                                    <FadeLoader color={"#f39633"} height={10} />
                                </div>
                            </Col>
                        </Row>
                    </div>
                </div>
            </div>
        )
    }
    console.log("has:", hasPermission, checkModulePermission)
    return (
        <>
            <Route
                {...rest}
                render={(matchProps) => {
                    if (isAuth) {
                        return (userRole == roles.ROLE_ADMIN || hasPermission || checkModulePermission == "dashboard") ? (
                            <DashboardLayout>
                                <Component {...matchProps} />
                            </DashboardLayout>
                        ) : (
                            <AccessDenied />
                        )
                    } else {
                        return (
                            <Redirect
                                to={{
                                    pathname: "/",
                                    state: { from: matchProps.location },
                                }}
                            />
                        )
                    }
                }}
            />
        </>
    );
};

export default DashboardLayoutRoute
