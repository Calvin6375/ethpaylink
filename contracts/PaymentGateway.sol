// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title PaymentGateway
 * @dev A decentralized Ethereum payment gateway that stores payment requests
 * and emits events on successful payments
 */
contract PaymentGateway {
    // Struct to store payment request details
    struct PaymentRequest {
        string id;              // Unique payment identifier
        uint256 amount;         // Payment amount in wei
        address payer;          // Address of the payer
        bool isPaid;            // Payment status
        uint256 timestamp;      // When payment was received
    }

    // Mapping from payment ID to PaymentRequest
    mapping(string => PaymentRequest) public payments;
    
    // Owner of the contract
    address public owner;
    
    // Event emitted when a payment is received
    event PaymentReceived(
        address indexed payer,
        uint256 amount,
        string indexed paymentId,
        uint256 timestamp
    );
    
    // Event emitted when a payment link is created
    event PaymentLinkCreated(
        string indexed paymentId,
        uint256 amount,
        address indexed creator
    );

    // Modifier to restrict access to owner only
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    // Constructor sets the owner
    constructor() {
        owner = msg.sender;
    }

    /**
     * @dev Create a new payment link
     * @param _id Unique payment identifier
     * @param _amount Payment amount in wei
     */
    function createPaymentLink(string memory _id, uint256 _amount) external {
        require(bytes(_id).length > 0, "Payment ID cannot be empty");
        require(_amount > 0, "Amount must be greater than zero");
        require(!payments[_id].isPaid, "Payment already exists and is paid");

        // Check if this is a new payment ID
        require(bytes(payments[_id].id).length == 0, "Payment ID already exists");

        payments[_id] = PaymentRequest({
            id: _id,
            amount: _amount,
            payer: address(0),
            isPaid: false,
            timestamp: 0
        });

        emit PaymentLinkCreated(_id, _amount, msg.sender);
    }

    /**
     * @dev Pay for a payment request
     * @param _id Payment identifier
     */
    function pay(string memory _id) external payable {
        require(bytes(_id).length > 0, "Payment ID cannot be empty");
        require(bytes(payments[_id].id).length > 0, "Payment request does not exist");
        require(!payments[_id].isPaid, "Payment already received");
        require(msg.value >= payments[_id].amount, "Insufficient payment amount");

        // Update payment details
        payments[_id].isPaid = true;
        payments[_id].payer = msg.sender;
        payments[_id].timestamp = block.timestamp;

        // Refund excess amount if any
        if (msg.value > payments[_id].amount) {
            payable(msg.sender).transfer(msg.value - payments[_id].amount);
        }

        // Emit payment event
        emit PaymentReceived(msg.sender, payments[_id].amount, _id, block.timestamp);
    }

    /**
     * @dev Get payment request details
     * @param _id Payment identifier
     * @return PaymentRequest struct
     */
    function getPayment(string memory _id) external view returns (PaymentRequest memory) {
        return payments[_id];
    }

    /**
     * @dev Withdraw contract balance (owner only)
     */
    function withdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds to withdraw");
        payable(owner).transfer(balance);
    }

    /**
     * @dev Get contract balance
     * @return uint256 Balance in wei
     */
    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /**
     * @dev Fallback function to receive ETH
     */
    receive() external payable {
        // Allow contract to receive ETH
    }
}

