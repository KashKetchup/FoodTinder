package com.example;

import java.io.IOException;
import java.io.PrintWriter;

import com.fasterxml.jackson.databind.ObjectMapper;

import dto.RegisterRequest;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tinderBack.FTException;
import tomcatIntegration.FTServlet;

public class RegisterServlet extends FTServlet{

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
            
            if (salt == null) {
                jsonOut = "{\"state_flag\": 0}";
            } else {
                jsonOut = String.format(
                    "{\"state_flag\": 1, \"salt\": \"%s\"}", salt);
            }
            out.print(jsonOut);
            out.flush();
        } catch (FTException fte) {
            out.print("{\"state_flag\": 0}");
            System.out.println("\nRegisterServlet: Error while accessing to FoodTinder:\n" 
                + fte.getMessage());
        } finally {
            out.close();
        }
    }


    @Override 
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
    throws ServletException, IOException {
    	req.setCharacterEncoding("UTF-8");

        RegisterRequest regQuery = objectMapper.readValue(req.getInputStream(), RegisterRequest.class);

        String login = regQuery.login();
        String pass = regQuery.pass();
        
        PrintWriter out = resp.getWriter();
        try {
            int add_flag = foodTinder.addUserQuery(login, pass);
            out.print("{\"state_flag\": 1, \"user_exist\": %d}".formatted(add_flag));

        } catch (FTException fte) {
            out.print("{\"state_flag\": 0}");
            System.out.println("RegisterServlet: Cannot add new User: \n" + fte.getMessage());
        }
    }
}
