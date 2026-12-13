package com.example;

import java.io.IOException;
import java.io.PrintWriter;
import java.security.NoSuchAlgorithmException;

import com.fasterxml.jackson.databind.ObjectMapper;

import dto.LoginRequest;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.FTException;
import tomcatIntegration.FTServlet;

public class LogoutServlet extends FTServlet{
    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
    	req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();
        try {
            String token = ServletUtils.getToken(req, resp, foodTinder.getTokenLifeTime());
            if (foodTinder.logout(token)) {
                Cookie loginCookie = new Cookie("login", "");
                Cookie tokenCookie = new Cookie("token", "");
                loginCookie.setMaxAge(0);
                tokenCookie.setMaxAge(0);
                loginCookie.setPath("/");
                tokenCookie.setPath("/");
                resp.addCookie(loginCookie);
                resp.addCookie(tokenCookie);
                out.print("{\"state_flag\": 1, \"exit_flag\": 1}");
            } else {
                out.print("{\"state_flag\": 1, \"exit_flag\": 0}");
            }
        } catch (FTException fte) {
            out.print("{\"state_flag\": 0}");
            System.out.println("LoginServlet: Cannot remove token:\n" + fte.getMessage());
        } finally {
            out.close();
        }
    }
}
