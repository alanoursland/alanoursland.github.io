<HTML>
<HEAD>
    <TITLE>Create a set of flashcards</TITLE>
</HEAD>
<BODY BGCOLOR=#ffffff>
<?php
    if( isset($title) && isset( $desc ) && isset( $email ) && 
        $title!="" && $desc!="" && $email!="" )
    {
        echo "Not implemented.";
    }
    else
    {
        if( !isset($title) ) { $title=""; } else
        if( $title=="" ) { echo "Title is not set.<P>"; }
        if( !isset($desc) ) { $desc=""; } else 
        if( $desc=="" ) { echo "Description is not set.<P>"; }
        if( !isset($email) ) { $email=""; } else 
        if( $email=="" ) { echo "Email is not set or is not valid.<P>"; }
        if( !isset($sponsor) ) { $sponsor=""; }
        if( !isset($sponsorurl) ) { $sponsorurl=""; }
        
        echo "Enter the following information. An id and passcode will be ";
        echo "sent to the email address you specify. Your email address will not";
        echo "be given to anyone or used for any other purpose. Once you have the";
        echo "id and password, you may edit your flash cards.<P>";
        echo "<form method=\"post\" action=\"createfc.php3\">";
        echo "    Name:<input type=\"Text\" name=\"title\" value=\"$title\"> <I>The title of this set of flash cards.</I><br>";
        echo "    Description:<input type=\"Text\" name=\"desc\" value=\"$desc\"><I>A short description of the flash cards.</I><br>";
        echo "    Email:<input type=\"Text\" name=\"email\" value=\"$email\"><I>Your email address so we can send you the password.</I><BR>";
        echo "    Sponsor:<input type=\"Text\" name=\"sponsor\" value=\"$sponsor\"><I>Your name or your web site's name. It will be shown as the sponsor of this set of flash cards. You may leave this blank.</I><BR>";
        echo "    Sponsor URL:<input type=\"Text\" name=\"sponsorurl\" value=\"$sponsorurl\"><I>A URL you would like to associate with the sponsor name. You may leave this blank.</I><BR>";
        echo "    <input type=\"Submit\" name=\"submit\" value=\"Create Flash Cards\">";
        echo "</form>";
    }
?>
<HR>
<A HREF="../">Back to Online Education at Oursland.net</A>
</BODY>
</HTML>
