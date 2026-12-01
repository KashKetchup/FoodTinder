package com.example;

import java.io.IOException;
import java.io.PrintWriter;
import java.math.BigInteger;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.FTException;
import tomcatIntegration.FTServlet;

public class LoginServlet extends FTServlet{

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

            System.out.println(salt + ' ' + challenge);

            if (salt == null || challenge == null) {
                jsonOut = "{\"state_flag\": \"0\"}";
            } else {
                jsonOut = String.format("{\"state_flag\": \"1\", \"salt\": \"%s\"," 
                    + " \"challenge\": \"%s\"}",
                salt, challenge
                );
            }
            out.print(jsonOut);
        } catch (FTException fte) {
            out.print("{\"state_flag\": \"0\"}");
            System.out.println("LoginServlet: Cannot get salt or challenge:\n" + fte.getMessage());
        } finally {
            out.close();
        }
    }

    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) 
    throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        PrintWriter out = resp.getWriter();

        String s_challenge = req.getParameter("s_challenge");
        String login = req.getParameter("Login");
        String h_password = req.getParameter("Password");       //В hex фoрмате
        String c_challenge = req.getParameter("c_challenge");
            
        try {
            if (foodTinder.checkPass(login, h_password, s_challenge, c_challenge)) {
                out.print("{\"state_flag\": \"1\", \"enter_flag\": \"1\"}");
            } else {
                out.print("{\"state_flag\": \"1\", \"enter_flag\": \"0\"}");
            }
        } catch (FTException fte) {
            out.print("{\"state_flag\": \"0\"}");
            System.out.println("LoginServlet: Cannot add token:\n" + fte.getMessage());
        } catch (NoSuchAlgorithmException ae) {
            out.print("{\"state_flag\": \"0\"}");
            System.out.println("LoginServlet: Cannot get hash(digest):\n" + ae.getMessage());

        }finally {
            out.close();
        }
    }
}
