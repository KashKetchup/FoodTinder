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

public class LoginServlet extends FTServlet{

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override 
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {

        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();
        String jsonOut;
        

        try {
            String salt = foodTinder.getSalt();
            String challenge = foodTinder.getChallenge();

            if (salt == null || challenge == null) {
                jsonOut = "{\"state_flag\": 0}";
            } else {
                jsonOut = String.format("{\"state_flag\": 1, \"salt\": \"%s\"," 
                    + " \"challenge\": \"%s\"}",
                salt, challenge
                );
            }
            out.print(jsonOut);
        } catch (FTException fte) {
            out.print("{\"state_flag\": 0}");
            System.out.println("LoginServlet: Cannot get salt or challenge:\n" + fte.getMessage());
        } finally {
            out.close();
        }
    }

    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
    	req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();

        LoginRequest loginRequest = objectMapper.readValue(req.getInputStream(), LoginRequest.class);
        String s_challenge = loginRequest.servChallenge();
        String login = loginRequest.login();
        String h_password = loginRequest.password();    //В hex фoрмате
        String c_challenge = loginRequest.clientChallenge();
        try {
            if (foodTinder.checkPass(login, h_password, s_challenge, c_challenge)) {
                Cookie loginCookie = new Cookie("login", "1");
                Cookie tokenCookie = new Cookie("token", h_password);
                loginCookie.setMaxAge(foodTinder.getTokenLifeTime());
                tokenCookie.setMaxAge(foodTinder.getTokenLifeTime());
                loginCookie.setPath("/");
                tokenCookie.setPath("/");
                resp.addCookie(loginCookie);
                resp.addCookie(tokenCookie);
                out.print("{\"state_flag\": 1, \"enter_flag\": 1}");
            } else {
                out.print("{\"state_flag\": 1, \"enter_flag\": 0}");
            }
        } catch (FTException fte) {
            out.print("{\"state_flag\": 0}");
            System.out.println("LoginServlet: Cannot add token:\n" + fte.getMessage());
        } catch (NoSuchAlgorithmException ae) {
            out.print("{\"state_flag\": 0}");
            System.out.println("LoginServlet: Cannot get hash(digest):\n" + ae.getMessage());

        } finally {
            out.close();
        }
    }
}
