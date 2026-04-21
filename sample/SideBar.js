import React, { useEffect, useState } from 'react'
import { NavLink, useHistory } from "react-router-dom";
import { EmptyLocalStorage, GetUserRole, Logout } from "../services/auth/auth.service";
import { toast } from "react-toastify";
import {
    RiDashboardLine,
    RiGroupLine,
    RiTeamLine,
    RiMailSendLine,
    RiSettings3Line,
    RiFileTextLine,
    RiFileEditLine,
    RiQuestionAnswerLine,
    RiMusicLine,
    RiLayoutMasonryLine,
    RiPaletteLine,
    RiEmojiStickerLine,
    RiGiftLine,
    RiStarLine
} from "react-icons/ri";
import swal from "sweetalert";
import { roles } from "../utils/constants";

function SideBar({ sidebarOpen = true }) {
    let history = useHistory();
    const [loggedInUser, setLoggedInUser] = useState(null);

    useEffect(() => {
        let role = GetUserRole()
        if (role) {
            setLoggedInUser(role)
        }
    }, [])

    async function handleLogout() {
        swal({
            title: "Are you sure?",
            text: "Are you sure you want to logout?",
            icon: "warning",
            buttons: true,
            dangerMode: true,
        }).then(async (willShip) => {
            if (willShip) {
                await Logout();
                toast.success("logged out successfully");
                await EmptyLocalStorage();
                history.push('/');
            }
        })
    }

    //////////////***************ADMIN**********////////////////////
    if (loggedInUser && loggedInUser == roles.ROLE_ADMIN) {
        return (
            <div className="d-flex flex-column flex-shrink-0 p-3 bg-light">
                <ul className="nav nav-pills flex-column mb-auto">
                    <li className="nav-item">
                        <NavLink to="/dashboard" className="nav-link" activeClassName="active">
                            <RiDashboardLine />
                            <span>Dashboard</span>
                        </NavLink>
                    </li>

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/user-management" className="nav-link" activeClassName="active">
                                <RiTeamLine />
                                <span>Users</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/event-management" className="nav-link" activeClassName="active">
                                <RiMailSendLine />
                                <span>Events</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/template-management" className="nav-link" activeClassName="active">
                                <RiLayoutMasonryLine />
                                <span>Templates</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/background-colors" className="nav-link" activeClassName="active">
                                <RiPaletteLine />
                                <span>Background Color</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/stickers" className="nav-link" activeClassName="active">
                                <RiEmojiStickerLine />
                                <span>Stickers</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/audio-library" className="nav-link" activeClassName="active">
                                <RiMusicLine />
                                <span>Audio Library</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/event-categories" className="nav-link" activeClassName="active">
                                <RiSettings3Line />
                                <span>Event Categories</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/popular-category" className="nav-link" activeClassName="active">
                                <RiStarLine />
                                <span>Popular Categories</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/invitation-packages" className="nav-link" activeClassName="active">
                                <RiGiftLine />
                                <span>Invitation Packages</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/pages" className="nav-link" activeClassName="active">
                                <RiFileTextLine />
                                <span>Pages</span>
                            </NavLink>
                        </li>
                    )}

                    {loggedInUser == roles.ROLE_ADMIN && (
                        <li className="nav-item">
                            <NavLink to="/faqs" className="nav-link" activeClassName="active">
                                <RiQuestionAnswerLine />
                                <span>FAQs</span>
                            </NavLink>
                        </li>
                    )}
                </ul>
            </div>
        )
    }


    ///////**********MODERATOR***********/////////////////
    return (
        <div className="d-flex flex-column flex-shrink-0 p-3 bg-light">
            <ul className="nav nav-pills flex-column mb-auto">
                <li className="nav-item">
                    <NavLink to="/dashboard" className="nav-link" activeClassName="active">
                        <RiDashboardLine />
                        <span>Dashboard</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/user-management" className="nav-link" activeClassName="active">
                        <RiGroupLine />
                        <span>User Management</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/event-management" className="nav-link" activeClassName="active">
                        <RiMailSendLine />
                        <span>Events</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/template-management" className="nav-link" activeClassName="active">
                        <RiLayoutMasonryLine />
                        <span>Templates</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/background-colors" className="nav-link" activeClassName="active">
                        <RiPaletteLine />
                        <span>Background Color</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/stickers" className="nav-link" activeClassName="active">
                        <RiEmojiStickerLine />
                        <span>Stickers</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/audio-library" className="nav-link" activeClassName="active">
                        <RiMusicLine />
                        <span>Audio Library</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/event-categories" className="nav-link" activeClassName="active">
                        <RiSettings3Line />
                        <span>Event Categories</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/popular-category" className="nav-link" activeClassName="active">
                        <RiStarLine />
                        <span>Popular Category</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/invitation-packages" className="nav-link" activeClassName="active">
                        <RiGiftLine />
                        <span>Invitation Packages</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/pages" className="nav-link" activeClassName="active">
                        <RiFileTextLine />
                        <span>Pages</span>
                    </NavLink>
                </li>

                <li className="nav-item">
                    <NavLink to="/faqs" className="nav-link" activeClassName="active">
                        <RiQuestionAnswerLine />
                        <span>FAQs</span>
                    </NavLink>
                </li>
            </ul>
        </div>
    )
}

export default SideBar
