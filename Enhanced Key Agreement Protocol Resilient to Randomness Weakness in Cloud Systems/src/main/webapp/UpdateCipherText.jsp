
<%@ include file="connect.jsp" %>

<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
<title>Owner:: SDS</title>
<meta name="keywords" content="star, css templates, CSS, HTML" />
<meta name="description" content="Star is a free CSS template from templatemo.com" />
<link href="templatemo_style.css" rel="stylesheet" type="text/css" />
<style type="text/css">
<!--
.style1 {
	color: #FF0000;
	font-weight: bold;
}
.style2 {
	color: #FF0000;
	font-style: italic;
	font-weight: bold;
}
-->
</style>
</head>
<body>
<div id="templatemo_wrapper">
	<div id="templatemo_left_column">
        <div id="site_title">
            <h1><a href="http://www.tmksinfotech.com" target="_parent"><span>Enhanced Key Agreement Protocol Resilient to Randomness Weakness in Cloud Systems</span></a></h1>
            <p>&nbsp;</p>
        </div> <!-- end of site_title -->
        
        <div id="templatemo_sidebar">
        
        	<div class="service_section">
            
            	<h2>OwnerMain </h2>
        
                <ul class="service_list">
                    <li><a href="DataProviderMain.jsp">Home</a></li>
                    
                    <li><a href="index.html">Logout</a></li>
                </ul>

			</div>
            
      </div>
	</div> <!-- end of left column -->
    
    <div id="templatemo_right_column">
    
    	<div id="templatemo_menu">
    
            <ul>
                <li><a href="" target="_parent" >Home</a></li>
                <li><a href="" target="_parent" class="current">Owner</a></li>
                <li><a href="" target="_parent">CSP</a></li>
                <li><a href="">KGC</a></li>
                <li><a href="" target="_parent">Users</a></li>
                
            </ul>
        
        </div> <!-- end of templatemo_menu -->
        
        <div id="templatemo_content_wrapper">
        
        	<div id="templatemo_content">
       			
                <h2>CIPHER TEXT UPDATION </h2>
                <p>&nbsp;</p>
                <form id="form1" name="form1" method="post" action="FileContents1.jsp">
                  <p>&nbsp;</p>
                  <p>
                  <span class="style2">Select Your File Name</span> 
				   <select name="fname">
				    	<%
						try 
					{
	
					String s2,s3=null;
        			String ow=(String)application.getAttribute("owner");
          			String query="select * from ownerfiles where owner='"+ow+"' "; 
           		    Statement st=connection.createStatement();
          		    ResultSet rs=st.executeQuery(query);
		while ( rs.next() )
	    {
	
		s3=rs.getString(2);
				  
				  %>
                  <option> <% out.print(s3); %> </option>
                    
                  </p>
                  <p>&nbsp;</p>
				  
				  <%
		  }
		}
		catch(Exception e)
          {
            out.println(e.getMessage());
          }		  
              %>
			  </select>
                    <input type="submit" name="Submit" value="View Contents" />
			    </form>
                <p>&nbsp;</p>
                <p class="style1">&nbsp;</p>
                 
          </div>
        
        </div> <!-- end of templatemo_content_wrapper --><div id="templatemo_content_bottom"></div>
    
    </div>

</div> <!-- end of templatemo_wrapper -->

<div id="templatemo_footer_wrapper">

	</body>
</html>